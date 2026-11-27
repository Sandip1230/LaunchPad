import mongoose from 'mongoose';

const activityEntrySchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    actorName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    entityType: {
      type: String,
      enum: ['task', 'milestone', 'event', 'announcement'],
      required: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    details: {
      type: String,
      trim: true,
      maxlength: 240,
      default: '',
    },
  },
  { timestamps: true }
);

activityEntrySchema.index({ createdAt: -1 });

export default mongoose.model('ActivityEntry', activityEntrySchema);
