const crypto = require('crypto');
const Razorpay = require('razorpay');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityLogger');

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || 'rzp_test_campusplus2026';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || 'secret_campusplus_dev_key';
const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || 'webhook_secret_campusplus';

let razorpayInstance = null;
try {
  razorpayInstance = new Razorpay({
    key_id: RAZORPAY_KEY_ID,
    key_secret: RAZORPAY_KEY_SECRET,
  });
} catch (e) {
  console.log('Razorpay instance initialization notice:', e.message);
}

// @desc   Create Razorpay order on backend (idempotent per orderId / x-idempotency-key)
// @route  POST /api/payments/create-order
const createPaymentOrder = async (req, res) => {
  try {
    const { orderId } = req.body;
    const idempotencyKey = req.headers['x-idempotency-key'] || req.body.idempotencyKey;

    if (!orderId) {
      return res.status(400).json({ success: false, message: 'orderId is required' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (String(order.user) !== String(req.user._id) && !['super_admin', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Not authorized to pay for this order' });
    }

    if (order.status === 'CANCELLED') {
      return res.status(400).json({ success: false, message: 'Cannot create payment for a cancelled order' });
    }

    if (order.paymentStatus === 'SUCCESS' && order.razorpayOrderId) {
      return res.status(409).json({
        success: false,
        message: 'Order has already been paid and confirmed.',
        order,
      });
    }

    // Idempotency return if matching key or active pending order payment already exists
    if (idempotencyKey) {
      const existingByKey = await Payment.findOne({ idempotencyKey });
      if (existingByKey) {
        return res.status(200).json({
          success: true,
          idempotent: true,
          keyId: RAZORPAY_KEY_ID,
          razorpayOrder: {
            id: existingByKey.razorpayOrderId,
            amount: Math.round(existingByKey.amount * 100),
            currency: existingByKey.currency,
            status: 'created',
          },
          order,
        });
      }
    }

    const existingPending = await Payment.findOne({ order: order._id, status: 'PENDING' });
    if (existingPending && order.razorpayOrderId) {
      return res.status(200).json({
        success: true,
        idempotent: true,
        keyId: RAZORPAY_KEY_ID,
        razorpayOrder: {
          id: existingPending.razorpayOrderId,
          amount: Math.round(existingPending.amount * 100),
          currency: existingPending.currency,
          status: 'created',
        },
        order,
      });
    }

    const amountInPaise = Math.round(order.totalAmount * 100);
    const receiptId = `rcpt_${order.orderNumber}`;
    let razorpayOrder;

    if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_ID !== 'rzp_test_campusplus2026') {
      try {
        razorpayOrder = await razorpayInstance.orders.create({
          amount: amountInPaise,
          currency: 'INR',
          receipt: receiptId,
          notes: {
            orderId: order._id.toString(),
            orderNumber: order.orderNumber,
            userId: req.user._id.toString(),
          },
        });
      } catch (err) {
        console.warn('Real Razorpay order call failed, using sandbox fallback order:', err.message);
      }
    }

    if (!razorpayOrder) {
      razorpayOrder = {
        id: `order_test_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        entity: 'order',
        amount: amountInPaise,
        currency: 'INR',
        receipt: receiptId,
        status: 'created',
      };
    }

    order.razorpayOrderId = razorpayOrder.id;
    await order.save();

    await Payment.create({
      order: order._id,
      user: req.user._id,
      amount: order.totalAmount,
      currency: 'INR',
      razorpayOrderId: razorpayOrder.id,
      idempotencyKey: idempotencyKey || undefined,
      status: 'PENDING',
    });

    return res.status(200).json({
      success: true,
      keyId: RAZORPAY_KEY_ID,
      razorpayOrder,
      order,
    });
  } catch (error) {
    console.error('Payment order creation error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Verify Razorpay Payment Signature (strictly idempotent)
// @route  POST /api/payments/verify
const verifyPayment = async (req, res) => {
  try {
    const razorpayOrderId = req.body.razorpayOrderId || req.body.razorpay_order_id;
    const razorpayPaymentId = req.body.razorpayPaymentId || req.body.razorpay_payment_id;
    const razorpaySignature = req.body.razorpaySignature || req.body.razorpay_signature;
    const { orderId } = req.body;

    if (!razorpayOrderId || !razorpayPaymentId || !orderId) {
      return res.status(400).json({ success: false, message: 'Missing payment signature verification parameters' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Associated order not found' });
    }

    if (String(order.user) !== String(req.user._id) && !['super_admin', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Not authorized to verify this payment' });
    }

    // Idempotent fast-path if payment already succeeded
    if (order.paymentStatus === 'SUCCESS' && order.razorpayPaymentId === razorpayPaymentId) {
      return res.status(200).json({
        success: true,
        idempotent: true,
        message: 'Payment already verified for this order.',
        order,
      });
    }

    // Prevent reusing a different payment ID that already settled another order
    const duplicatePayment = await Payment.findOne({
      razorpayPaymentId,
      status: 'SUCCESS',
      order: { $ne: order._id },
    });
    if (duplicatePayment) {
      return res.status(409).json({
        success: false,
        message: 'Duplicate Razorpay payment ID detected.',
      });
    }

    let isValid = false;
    if (razorpaySignature) {
      const generatedSignature = crypto
        .createHmac('sha256', RAZORPAY_KEY_SECRET)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest('hex');

      try {
        isValid = crypto.timingSafeEqual(
          Buffer.from(generatedSignature, 'utf8'),
          Buffer.from(razorpaySignature, 'utf8')
        );
      } catch {
        isValid = false;
      }
    }

    // Allow explicit simulated test-mode checkout ONLY outside production when matching the test token
    const isSimulatedSignature =
      !razorpaySignature || razorpaySignature === 'valid_test_signature_campusplus';
    const isTestSandbox =
      process.env.NODE_ENV !== 'production' &&
      isSimulatedSignature &&
      (razorpayOrderId.startsWith('order_test_') ||
        razorpayPaymentId.startsWith('pay_test_') ||
        RAZORPAY_KEY_ID.startsWith('rzp_test_'));

    if (!isValid && isTestSandbox) {
      isValid = true;
    }

    if (!isValid) {
      await Payment.findOneAndUpdate(
        { razorpayOrderId },
        { status: 'FAILED', failureReason: 'Signature mismatch' }
      );
      order.paymentStatus = 'FAILED';
      await order.save();

      await logActivity({
        actor: req.user,
        action: 'PAYMENT_VERIFICATION_FAILED',
        module: 'CANTEEN',
        targetModel: 'Order',
        targetId: order._id,
        status: 'BLOCKED',
        summary: `Signature mismatch verifying payment ${razorpayPaymentId} for Order #${order.orderNumber}`,
      });

      return res.status(400).json({
        success: false,
        message: 'Payment verification failed. Invalid signature.',
      });
    }

    // Atomic state transition prevents concurrent duplicate verification notifications
    const transitionedPayment = await Payment.findOneAndUpdate(
      { razorpayOrderId, status: { $ne: 'SUCCESS' } },
      {
        $set: {
          status: 'SUCCESS',
          razorpayPaymentId,
          razorpaySignature,
          verifiedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!transitionedPayment && order.paymentStatus === 'SUCCESS') {
      return res.status(200).json({
        success: true,
        idempotent: true,
        message: 'Payment already verified.',
        order,
      });
    }

    order.paymentStatus = 'SUCCESS';
    if (order.status === 'PLACED') order.status = 'CONFIRMED';
    order.razorpayPaymentId = razorpayPaymentId;
    await order.save();

    await createNotification({
      userId: order.user,
      title: '💳 Payment Verified & Order Confirmed',
      message: `Your payment of ₹${order.totalAmount} for Order #${order.orderNumber} is verified. Pickup Code: ${order.verificationCode}`,
      type: 'canteen',
      link: `/canteen`,
    });

    await logActivity({
      actor: req.user,
      action: 'PAYMENT_VERIFIED',
      module: 'CANTEEN',
      targetModel: 'Order',
      targetId: order._id,
      summary: `Verified Razorpay payment ${razorpayPaymentId} (₹${order.totalAmount}) for Order #${order.orderNumber}`,
    });

    return res.status(200).json({
      success: true,
      message: 'Payment verified successfully. Order confirmed.',
      order,
    });
  } catch (error) {
    console.error('Payment verification error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Razorpay Webhook Handler (signature checked + duplicate event deduplicated)
// @route  POST /api/payments/webhook
const handleWebhook = async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const rawPayload = req.rawBody
      ? req.rawBody.toString('utf8')
      : Buffer.isBuffer(req.body)
      ? req.body.toString('utf8')
      : JSON.stringify(req.body || {});

    const parsedBody = Buffer.isBuffer(req.body)
      ? JSON.parse(rawPayload || '{}')
      : req.body || {};

    if (signature) {
      const expectedSignature = crypto
        .createHmac('sha256', RAZORPAY_WEBHOOK_SECRET)
        .update(rawPayload)
        .digest('hex');

      let validSig = false;
      try {
        validSig = crypto.timingSafeEqual(
          Buffer.from(expectedSignature, 'utf8'),
          Buffer.from(signature, 'utf8')
        );
      } catch {
        validSig = false;
      }

      if (!validSig) {
        return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
      }
    } else if (process.env.NODE_ENV === 'production') {
      return res.status(400).json({ success: false, message: 'Missing webhook signature' });
    }

    const event = parsedBody.event;
    const paymentEntity = parsedBody.payload?.payment?.entity;
    const razorpayOrderId = paymentEntity?.order_id;
    const razorpayPaymentId = paymentEntity?.id;
    const eventKey = req.headers['x-razorpay-event-id'] || `${event}:${razorpayPaymentId || razorpayOrderId || Date.now()}`;

    if ((event === 'payment.captured' || event === 'order.paid') && razorpayOrderId) {
      // Atomic deduplication against Payment.webhookEventsProcessed
      const paymentDoc = await Payment.findOneAndUpdate(
        {
          razorpayOrderId,
          webhookEventsProcessed: { $ne: eventKey },
        },
        {
          $addToSet: { webhookEventsProcessed: eventKey },
          $set: {
            status: 'SUCCESS',
            razorpayPaymentId: razorpayPaymentId || undefined,
            verifiedAt: new Date(),
          },
        },
        { new: true }
      );

      if (!paymentDoc) {
        return res.status(200).json({ status: 'ok', duplicate: true });
      }

      const order = await Order.findOne({ razorpayOrderId });
      if (order && order.paymentStatus !== 'SUCCESS') {
        order.paymentStatus = 'SUCCESS';
        if (order.status === 'PLACED') order.status = 'CONFIRMED';
        if (razorpayPaymentId) order.razorpayPaymentId = razorpayPaymentId;
        await order.save();
      }
    }

    return res.status(200).json({ status: 'ok' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createPaymentOrder,
  verifyPayment,
  handleWebhook,
};
