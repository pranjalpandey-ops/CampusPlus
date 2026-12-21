const mongoose = require('mongoose');

const menuItemSchema = new mongoose.Schema(
  {
    canteen: { type: mongoose.Schema.Types.ObjectId, ref: 'Canteen', required: true },
    canteenSlug: { type: String, default: 'main-canteen' },
    name: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    category: {
      type: String,
      enum: ['Breakfast', 'Snacks', 'Meals', 'Beverages', 'Desserts', 'Fast Food', 'Specials'],
      default: 'Snacks',
    },
    isVeg: { type: Boolean, default: true },
    image: { type: String, required: true },
    rating: { type: Number, default: 4.6 },
    reviewsCount: { type: Number, default: 98 },
    isAvailable: { type: Boolean, default: true },
    preparationTime: { type: String, default: '8-10 mins' },
    isSpecial: { type: Boolean, default: false },
    specialValidDate: { type: Date, default: () => new Date() },
    availableQuantity: { type: Number, default: 40 },
    totalStock: { type: Number, default: 50 },
    dailyLimit: { type: Number, default: 50 },
    timeSlot: {
      type: String,
      enum: ['All Day', 'Breakfast', 'Lunch', 'Evening'],
      default: 'All Day',
    },
    foodCode: { type: String },
    calories: { type: String, default: '320 kcal' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('MenuItem', menuItemSchema);
