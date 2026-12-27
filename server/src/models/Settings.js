const mongoose = require('mongoose');

const heroSlideSchema = new mongoose.Schema(
  {
    image: {
      type: String,
      required: [true, 'Slide image is required'],
      trim: true,
    },
    publicId: {
      type: String,
      default: '',
      trim: true,
    },
    title: {
      type: String,
      default: '',
      trim: true,
    },
    subtitle: {
      type: String,
      default: '',
      trim: true,
    },
    buttonText: {
      type: String,
      default: '',
      trim: true,
    },
    buttonLink: {
      type: String,
      default: '/shop',
      trim: true,
    },
    order: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { _id: true }
);

const settingsSchema = new mongoose.Schema(
  {
    easypaisaNumber: {
      type: String,
      default: '03XX-XXXXXXX',
      trim: true,
    },
    easypaisaName: {
      type: String,
      default: 'Account Name',
      trim: true,
    },
    whatsappNumber: {
      type: String,
      default: '03XX-XXXXXXX',
      trim: true,
    },
    deliveryCharges: {
      type: Number,
      default: 299,
      min: 0,
    },
    announcementText: {
      type: String,
      default: '',
      trim: true,
    },
    returnPolicyText: {
      type: String,
      default: '',
      trim: true,
    },
    heroSlides: {
      type: [heroSlideSchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
