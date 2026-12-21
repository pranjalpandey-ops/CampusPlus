const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityLogger');
const { emitToUser, emitToCanteen, emitGlobal } = require('../services/realtimeService');
const {
  storeVerificationCode,
  lookupVerificationCode,
  consumeVerificationCode,
  cacheInvalidatePrefix,
} = require('../services/cacheService');

const generateUniquePickupCode = async () => {
  for (let i = 0; i < 8; i++) {
    const candidate = String(Math.floor(100000 + Math.random() * 900000));
    const collision = await Order.findOne({ verificationCode: candidate, verificationStatus: 'UNUSED' });
    if (!collision) return candidate;
  }
  return String(Math.floor(100000 + (Date.now() % 899999)));
};

// @desc   Create new order with live stock check + unique 6-digit verification code
// @route  POST /api/orders
const createOrder = async (req, res) => {
  const decrementedItems = [];
  const rollbackStock = async () => {
    for (const dec of decrementedItems) {
      await MenuItem.findByIdAndUpdate(dec.id, {
        $inc: { availableQuantity: dec.qty },
        $set: { isAvailable: true },
      }).catch(() => {});
    }
  };

  try {
    const { items, pickupTime, voucherCode, canteenId, canteenName, idempotencyKey } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Cart items cannot be empty' });
    }

    const cleanIdempotencyKey = idempotencyKey ? String(idempotencyKey).trim() : '';
    if (cleanIdempotencyKey) {
      const existingByKey = await Order.findOne({
        user: req.user._id,
        idempotencyKey: cleanIdempotencyKey,
      });
      if (existingByKey) {
        return res.status(409).json({
          success: false,
          duplicate: true,
          message: `Duplicate submission blocked — Order #${existingByKey.orderNumber} was already created.`,
          order: existingByKey,
        });
      }
    } else {
      const recentWindow = new Date(Date.now() - 8000);
      const recentOrder = await Order.findOne({
        user: req.user._id,
        status: { $ne: 'CANCELLED' },
        createdAt: { $gte: recentWindow },
      }).sort({ createdAt: -1 });
      if (
        recentOrder &&
        recentOrder.items.length === items.length &&
        recentOrder.items.every((ri, idx) => ri.quantity === Math.max(1, Number(items[idx]?.quantity) || 1))
      ) {
        return res.status(409).json({
          success: false,
          duplicate: true,
          message: `Identical order #${recentOrder.orderNumber} was just placed. Please wait a moment before reordering.`,
          order: recentOrder,
        });
      }
    }

    let resolvedCanteenId = canteenId || req.user.canteenId;
    let resolvedCanteenName = canteenName || 'Main Canteen';
    let subtotal = 0;
    const formattedItems = [];

    for (const item of items) {
      const qty = Math.max(1, Number(item.quantity) || 1);
      if (item._id && /^[0-9a-fA-F]{24}$/.test(String(item._id))) {
        const dbMenu = await MenuItem.findOneAndUpdate(
          {
            _id: item._id,
            isAvailable: true,
            $or: [
              { availableQuantity: { $gte: qty } },
              { availableQuantity: { $exists: false } },
            ],
          },
          { $inc: { availableQuantity: -qty } },
          { new: true }
        ).populate('canteen', 'name');

        if (!dbMenu) {
          await rollbackStock();
          const current = await MenuItem.findById(item._id).select('name isAvailable availableQuantity');
          if (!current) {
            return res.status(404).json({ success: false, message: 'Menu item not found.' });
          }
          if (!current.isAvailable) {
            return res.status(400).json({
              success: false,
              message: `'${current.name}' is currently Out of Stock.`,
            });
          }
          return res.status(400).json({
            success: false,
            message: `Only ${current.availableQuantity || 0} unit(s) of '${current.name}' available.`,
          });
        }

        decrementedItems.push({ id: dbMenu._id, qty });

        if (dbMenu.availableQuantity !== undefined && dbMenu.availableQuantity <= 0) {
          dbMenu.availableQuantity = 0;
          dbMenu.isAvailable = false;
          await dbMenu.save();
        }

        if (!resolvedCanteenId && dbMenu.canteen) {
          resolvedCanteenId = dbMenu.canteen._id || dbMenu.canteen;
          resolvedCanteenName = dbMenu.canteen.name || resolvedCanteenName;
        }
        const unitPrice = dbMenu.price;
        subtotal += unitPrice * qty;
        formattedItems.push({
          menuItem: dbMenu._id,
          name: dbMenu.name,
          price: unitPrice,
          quantity: qty,
          image: dbMenu.image,
        });

        emitGlobal('canteen:stock', { type: 'STOCK_DEDUCTED', item: dbMenu });
      } else {
        subtotal += item.price * qty;
        formattedItems.push({
          menuItem: item._id,
          name: item.name,
          price: item.price,
          quantity: qty,
          image: item.image,
        });
      }
    }

    let discount = 0;
    if (voucherCode && voucherCode.toUpperCase() === 'CAMPUSFIRST') {
      discount = 20;
    }

    const totalAmount = Math.max(0, subtotal - discount);
    const orderNumber = 'CN-' + Math.floor(10000 + Math.random() * 90000);
    const verificationCode = await generateUniquePickupCode();
    const transactionId = 'TXN-' + Math.floor(100000 + Math.random() * 900000);

    const order = await Order.create({
      orderNumber,
      transactionId,
      verificationCode,
      verificationStatus: 'UNUSED',
      user: req.user._id,
      canteen: resolvedCanteenId,
      canteenName: resolvedCanteenName,
      items: formattedItems,
      subtotal,
      discount,
      trayLevy: 0,
      totalAmount,
      pickupTime: pickupTime || 'Now (10 mins)',
      status: 'PLACED',
      paymentStatus: 'SUCCESS',
      paymentMethod: 'Campus Pay / UPI',
      ...(cleanIdempotencyKey ? { idempotencyKey: cleanIdempotencyKey } : {}),
    });

    await createNotification({
      userId: req.user._id,
      title: '🍔 Order Placed Successfully',
      message: `Order #${order.orderNumber} sent to ${order.canteenName}. 6-Digit Pickup Code: ${order.verificationCode}`,
      type: 'canteen',
      link: '/canteen',
    });

    await logActivity({
      actor: req.user,
      action: 'ORDER_PLACED',
      module: 'CANTEEN',
      targetModel: 'Order',
      targetId: order._id,
      summary: `Order #${order.orderNumber} placed at ${order.canteenName} (₹${order.totalAmount})`,
    });

    await storeVerificationCode(verificationCode, {
      orderId: String(order._id),
      orderNumber: order.orderNumber,
      canteenId: resolvedCanteenId ? String(resolvedCanteenId) : null,
      userId: String(req.user._id),
    });
    await Promise.all([
      cacheInvalidatePrefix('cache:admin:'),
      cacheInvalidatePrefix('cache:canteen:'),
    ]);

    emitToCanteen(order.canteen, 'canteen:order', { type: 'PLACED', order });
    emitToUser(req.user._id, 'order:updated', order);

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      order,
    });
  } catch (error) {
    await rollbackStock().catch(() => {});
    if (error.code === 11000 && error.keyPattern?.idempotencyKey) {
      return res.status(409).json({
        success: false,
        duplicate: true,
        message: 'Duplicate order submission blocked.',
      });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Get logged-in student's orders
const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .populate('canteen', 'name location')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, count: orders.length, orders });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Get single order by ID or orderNumber
const getOrderById = async (req, res) => {
  try {
    const isObjectId = req.params.id.match(/^[0-9a-fA-F]{24}$/);
    const order = await Order.findOne({
      $or: [isObjectId ? { _id: req.params.id } : null, { orderNumber: req.params.id }].filter(Boolean),
    })
      .populate('canteen', 'name location operatingHours')
      .populate('user', 'name email enrollmentNo');

    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    const isOwner = order.user?._id?.toString() === req.user._id.toString();
    const isAuthorizedVendor = req.user.role === 'canteen_owner' && req.user.canteenId?.toString() === order.canteen?._id?.toString();
    const isSuper = req.user.role === 'super_admin' || req.user.role === 'admin';
    if (!isOwner && !isAuthorizedVendor && !isSuper) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    return res.status(200).json({ success: true, order });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Canteen Owner gets all orders STRICTLY for their own canteenId
const getCanteenOrders = async (req, res) => {
  try {
    const query = {};
    if (req.user.role !== 'super_admin' && req.user.role !== 'admin') {
      if (!req.user.canteenId) {
        return res.status(403).json({ success: false, message: 'No canteenId associated with account.' });
      }
      query.canteen = req.user.canteenId;
    } else if (req.query.canteenId) {
      query.canteen = req.query.canteenId;
    }

    const orders = await Order.find(query)
      .populate('user', 'name email enrollmentNo phone branch year')
      .sort({ createdAt: -1 });

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayOrders = orders.filter((o) => new Date(o.createdAt) >= todayStart);
    const todayRevenue = todayOrders
      .filter((o) => o.paymentStatus === 'SUCCESS' && o.status !== 'CANCELLED')
      .reduce((sum, o) => sum + o.totalAmount, 0);

    const stats = {
      todayOrdersCount: todayOrders.length,
      placedCount: orders.filter((o) => o.status === 'PLACED').length,
      confirmedCount: orders.filter((o) => o.status === 'CONFIRMED').length,
      pendingCount: orders.filter((o) => ['PLACED', 'CONFIRMED'].includes(o.status)).length,
      preparingCount: orders.filter((o) => o.status === 'PREPARING').length,
      readyCount: orders.filter((o) => o.status === 'READY').length,
      collectedCount: orders.filter((o) => o.status === 'COLLECTED').length,
      cancelledCount: orders.filter((o) => o.status === 'CANCELLED').length,
      todayRevenue,
      totalTransactions: orders.filter((o) => o.paymentStatus === 'SUCCESS').length,
    };

    return res.status(200).json({ success: true, count: orders.length, stats, orders });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Canteen Owner gets transaction & earnings analytics strictly for their canteen
const getCanteenTransactions = async (req, res) => {
  try {
    const query = {};
    if (req.user.role !== 'super_admin' && req.user.role !== 'admin') {
      if (!req.user.canteenId) {
        return res.status(403).json({ success: false, message: 'No canteen assigned' });
      }
      query.canteen = req.user.canteenId;
    } else if (req.query.canteenId) {
      query.canteen = req.query.canteenId;
    }

    const orders = await Order.find(query)
      .populate('user', 'name email enrollmentNo')
      .sort({ createdAt: -1 });

    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const paidOrders = orders.filter((o) => o.paymentStatus === 'SUCCESS' && o.status !== 'CANCELLED');
    const refundedCancelled = orders.filter((o) => o.status === 'CANCELLED' || o.paymentStatus === 'REFUNDED');

    const todayEarnings = paidOrders
      .filter((o) => new Date(o.createdAt) >= todayStart)
      .reduce((s, o) => s + (o.totalAmount || 0), 0);
    const weeklyEarnings = paidOrders
      .filter((o) => new Date(o.createdAt) >= weekStart)
      .reduce((s, o) => s + (o.totalAmount || 0), 0);
    const monthlyEarnings = paidOrders
      .filter((o) => new Date(o.createdAt) >= monthStart)
      .reduce((s, o) => s + (o.totalAmount || 0), 0);
    const totalEarnings = paidOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
    const cancelledAmount = refundedCancelled.reduce((s, o) => s + (o.totalAmount || 0), 0);

    // Best-selling dishes aggregation
    const dishSales = {};
    paidOrders.forEach((o) => {
      (o.items || []).forEach((it) => {
        if (!dishSales[it.name]) {
          dishSales[it.name] = { name: it.name, unitsSold: 0, revenue: 0 };
        }
        dishSales[it.name].unitsSold += it.quantity || 1;
        dishSales[it.name].revenue += (it.price || 0) * (it.quantity || 1);
      });
    });
    const bestSellers = Object.values(dishSales)
      .sort((a, b) => b.unitsSold - a.unitsSold)
      .slice(0, 6);

    const transactions = orders.map((o) => ({
      _id: o._id,
      transactionId: o.transactionId || 'TXN-' + o.orderNumber.split('-')[1],
      orderNumber: o.orderNumber,
      paymentId: o.razorpayPaymentId || 'PAY-' + o.orderNumber.split('-')[1],
      student: o.user,
      items: o.items,
      totalAmount: o.totalAmount,
      status: o.status,
      paymentMethod: o.paymentMethod || 'Campus UPI',
      paymentStatus: o.paymentStatus,
      createdAt: o.createdAt,
    }));

    return res.status(200).json({
      success: true,
      count: transactions.length,
      analytics: {
        todayEarnings,
        weeklyEarnings,
        monthlyEarnings,
        totalEarnings,
        cancelledAmount,
        totalOrders: orders.length,
        completedOrders: orders.filter((o) => o.status === 'COLLECTED').length,
        bestSellers,
      },
      transactions,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Verify unique 6-digit pickup verification code
const verifyOrderCode = async (req, res) => {
  try {
    const { verificationCode, canteenId } = req.body;
    const targetCanteenId = req.user.canteenId || canteenId;

    if (!verificationCode) {
      return res.status(400).json({ success: false, message: 'Please provide a 6-digit verification code' });
    }

    const cachedCodeMeta = await lookupVerificationCode(verificationCode.trim());
    const query = { verificationCode: verificationCode.trim() };
    if (targetCanteenId) {
      query.canteen = targetCanteenId;
    }

    const order = await Order.findOne(query).populate('user', 'name email enrollmentNo phone branch');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Invalid Verification Code or order does not belong to this canteen.',
      });
    }

    if (order.status === 'CANCELLED') {
      return res.status(400).json({
        success: false,
        message: `Order #${order.orderNumber} was cancelled and cannot be collected.`,
        order,
      });
    }

    if (order.verificationStatus === 'USED' || order.status === 'COLLECTED') {
      return res.status(400).json({
        success: false,
        message: `Order #${order.orderNumber} code has ALREADY BEEN USED on ${new Date(order.verifiedAt || order.updatedAt).toLocaleTimeString()}.`,
        order,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Code Verified! Order #${order.orderNumber} is valid for pickup.`,
      cacheHit: Boolean(cachedCodeMeta),
      order,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Mark verified order as COLLECTED
const markOrderCollected = async (req, res) => {
  try {
    const { orderId } = req.body;
    const existing = await Order.findById(orderId);

    if (!existing) return res.status(404).json({ success: false, message: 'Order not found' });

    if (req.user.role === 'canteen_owner' && req.user.canteenId?.toString() !== existing.canteen?.toString()) {
      return res.status(403).json({ success: false, message: 'Order belongs to another canteen' });
    }

    if (existing.verificationStatus === 'USED' || existing.status === 'COLLECTED') {
      return res.status(400).json({ success: false, message: 'Order has already been collected.' });
    }

    const order = await Order.findOneAndUpdate(
      { _id: orderId, verificationStatus: 'UNUSED', status: { $ne: 'CANCELLED' } },
      {
        $set: {
          verificationStatus: 'USED',
          status: 'COLLECTED',
          verifiedBy: req.user._id,
          verifiedByName: req.user.name,
          verifiedAt: new Date(),
        },
      },
      { new: true }
    ).populate('user', 'name email');

    if (!order) {
      return res.status(409).json({ success: false, message: 'Order has already been collected or cancelled.' });
    }

    await consumeVerificationCode(order.verificationCode);
    await cacheInvalidatePrefix('cache:admin:');

    await createNotification({
      userId: order.user._id,
      title: '✅ Meal Handed Over',
      message: `Your order #${order.orderNumber} from ${order.canteenName} has been collected cleanly.`,
      type: 'canteen',
      link: '/canteen',
    });

    await logActivity({
      actor: req.user,
      action: 'ORDER_VERIFIED_COLLECTED',
      module: 'CANTEEN',
      targetModel: 'Order',
      targetId: order._id,
      summary: `Verified code ${order.verificationCode} & completed Order #${order.orderNumber}`,
    });

    emitToUser(order.user._id, 'order:updated', order);
    emitToCanteen(order.canteen, 'canteen:order', { type: 'COLLECTED', order });

    return res.status(200).json({
      success: true,
      message: `Order #${order.orderNumber} marked as COLLECTED and verification code closed.`,
      order,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Update order status (PLACED -> CONFIRMED -> PREPARING -> READY -> COLLECTED | CANCELLED)
const updateOrderStatus = async (req, res) => {
  try {
    const { status, reason } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    if (req.user.role === 'canteen_owner' && req.user.canteenId?.toString() !== order.canteen?.toString()) {
      return res.status(403).json({ success: false, message: 'Order belongs to another canteen' });
    }

    order.status = status;
    if (status === 'COLLECTED') {
      order.verificationStatus = 'USED';
      order.verifiedBy = req.user._id;
      order.verifiedByName = req.user.name;
      order.verifiedAt = new Date();
    }
    if (status === 'CANCELLED') {
      order.paymentStatus = 'REFUNDED';
      order.cancellationReason = reason || 'Cancelled by canteen kitchen';
    }
    await order.save();
    if (status === 'COLLECTED' || status === 'CANCELLED') {
      await consumeVerificationCode(order.verificationCode);
    }
    await cacheInvalidatePrefix('cache:admin:');

    const notifyMap = {
      CONFIRMED: {
        title: '🧾 Order Accepted',
        msg: `Order #${order.orderNumber} accepted by ${order.canteenName}.`,
      },
      PREPARING: {
        title: '👨‍🍳 Food Being Prepared',
        msg: `Order #${order.orderNumber} preparation has started at ${order.canteenName}.`,
      },
      READY: {
        title: '🍔 Canteen Order Ready!',
        msg: `Order #${order.orderNumber} is READY for pickup at ${order.canteenName}. Code: ${order.verificationCode}`,
      },
      CANCELLED: {
        title: '❌ Order Cancelled & Refunded',
        msg: `Order #${order.orderNumber} was cancelled (${order.cancellationReason}). Refund initiated.`,
      },
    };

    if (notifyMap[status]) {
      await createNotification({
        userId: order.user,
        title: notifyMap[status].title,
        message: notifyMap[status].msg,
        type: 'canteen',
        link: '/canteen',
      });
    }

    await logActivity({
      actor: req.user,
      action: `ORDER_STATUS_${status}`,
      module: 'CANTEEN',
      targetModel: 'Order',
      targetId: order._id,
      summary: `Order #${order.orderNumber} status updated to ${status}`,
    });

    emitToUser(order.user, 'order:updated', order);
    emitToCanteen(order.canteen, 'canteen:order', { type: 'STATUS', order });

    return res.status(200).json({ success: true, message: `Order status set to ${status}`, order });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  getCanteenOrders,
  getCanteenTransactions,
  verifyOrderCode,
  markOrderCollected,
  updateOrderStatus,
};
