const mongoose = require('mongoose');

const attendeeSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    status: {
      type: String,
      enum: ['invited', 'accepted', 'declined'],
      default: 'invited'
    }
  },
  { _id: false }
);

const eventNoteSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    authorName: {
      type: String,
      required: true,
      trim: true
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: true }
);

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: [120, 'Event title must be at most 120 characters']
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [1000, 'Description must be at most 1000 characters']
    },
    calendarId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Calendar',
      required: [true, 'Calendar ID is required'],
      index: true
    },
    creatorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    type: {
      type: String,
      enum: ['arrangement', 'reminder', 'task'],
      default: 'arrangement',
      required: true
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required']
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required']
    },
    allDay: {
      type: Boolean,
      default: false
    },
    color: {
      type: String,
      default: '#3b82f6',
      match: [/^#[0-9A-Fa-f]{6}$/, 'Invalid hex color format']
    },
    location: {
      type: String,
      default: '',
      trim: true,
      maxlength: [200, 'Location must be at most 200 characters']
    },
    status: {
      type: String,
      enum: ['pending', 'completed'],
      default: 'pending'
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium'
    },
    remindMinutesBefore: {
      type: Number,
      default: 15,
      min: 0
    },
    reminderEmailSent: {
      type: Boolean,
      default: false
    },
    attendees: [attendeeSchema],
    notes: [eventNoteSchema]
  },
  {
    timestamps: true
  }
);

eventSchema.index({ calendarId: 1, startDate: 1, endDate: 1 });

module.exports = mongoose.model('Event', eventSchema);
