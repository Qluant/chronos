const mongoose = require('mongoose');

const sharedUserSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['viewer', 'editor'],
      default: 'editor'
    },
    color: {
      type: String,
      default: '#10b981',
      match: [/^#[0-9A-Fa-f]{6}$/, 'Invalid hex color format']
    }
  },
  { _id: false }
);

const calendarSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Calendar name is required'],
      trim: true,
      maxlength: [80, 'Calendar name must be at most 80 characters']
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [300, 'Description must be at most 300 characters']
    },
    color: {
      type: String,
      default: '#3b82f6',
      match: [/^#[0-9A-Fa-f]{6}$/, 'Invalid hex color format']
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    isDefault: {
      type: Boolean,
      default: false
    },
    isVisible: {
      type: Boolean,
      default: true
    },
    sharedWith: [sharedUserSchema]
  },
  {
    timestamps: true
  }
);

calendarSchema.index({ 'sharedWith.user': 1 });

module.exports = mongoose.model('Calendar', calendarSchema);
