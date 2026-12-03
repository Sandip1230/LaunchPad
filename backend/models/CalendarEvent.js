import mongoose from 'mongoose';

const calendarEventSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: [120, 'Event title must be at most 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Event description must be at most 2000 characters'],
      default: '',
    },
    startsAt: {
      type: Date,
      required: [true, 'Event start date is required'],
    },
    endsAt: {
      type: Date,
      required: [true, 'Event end date is required'],
      validate: {
        validator(value) {
          return !this.startsAt || value > this.startsAt;
        },
        message: 'Event end must be after its start',
      },
    },
    allDay: {
      type: Boolean,
      default: false,
    },
    type: {
      type: String,
      enum: ['hackathon', 'meeting', 'deadline', 'team'],
      default: 'team',
    },
    location: {
      type: String,
      trim: true,
      maxlength: [160, 'Location must be at most 160 characters'],
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

calendarEventSchema.index({ projectId: 1, startsAt: 1, endsAt: 1 });

export default mongoose.model('CalendarEvent', calendarEventSchema);
