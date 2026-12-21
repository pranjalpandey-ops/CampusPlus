const mongoose = require('mongoose');

const canteenSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, default: 'Central Hub Dining OS with rapid digital tokens' },
    image: { type: String, default: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=600' },
    rating: { type: Number, default: 4.8 },
    avgWaitTime: { type: String, default: '~4 mins wait' },
    kitchenLoad: { type: String, default: '34% Low' },
    activeCounters: { type: Number, default: 5 },
    openHours: { type: String, default: '08:00 AM - 10:30 PM' },
    isOpen: { type: Boolean, default: true },
    location: { type: String, default: 'Student Activity Centre - Ground Floor' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Canteen', canteenSchema);
