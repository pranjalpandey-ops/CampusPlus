const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem' },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1 },
  image: { type: String },
});

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    transactionId: {
      type: String,
      default: () => 'TXN-' + Math.floor(100000 + Math.random() * 900000),
    },
    verificationCode: {
      type: String,
      default: () => String(Math.floor(100000 + Math.random() * 900000)),
    },
    verificationStatus: {
      type: String,
      enum: ['UNUSED', 'USED'],
      default: 'UNUSED',
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    canteen: { type: mongoose.Schema.Types.ObjectId, ref: 'Canteen', required: true },
    canteenName: { type: String, default: 'Main Canteen' },
    items: [orderItemSchema],
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    trayLevy: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    pickupTime: { type: String, default: 'Now (10 mins)' },
    status: {
      type: String,
      enum: ['PLACED', 'CONFIRMED', 'PREPARING', 'READY', 'COLLECTED', 'CANCELLED'],
      default: 'PLACED',
    },
    paymentMethod: { type: String, default: 'Campus UPI / Razorpay' },
    paymentStatus: {
      type: String,
      enum: ['PENDING', 'SUCCESS', 'FAILED', 'REFUNDED'],
      default: 'SUCCESS',
    },
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    idempotencyKey: { type: String },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verifiedByName: { type: String },
    verifiedAt: { type: Date },
    cancellationReason: { type: String },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ canteen: 1, status: 1, createdAt: -1 });
orderSchema.index({ verificationCode: 1, verificationStatus: 1 });
orderSchema.index({ razorpayOrderId: 1 }, { sparse: true });
orderSchema.index({ razorpayPaymentId: 1 }, { unique: true, sparse: true });
orderSchema.index(
  { user: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: 'string' } },
  }
);

module.exports = mongoose.model('Order', orderSchema);
