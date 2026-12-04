import mongoose from 'mongoose';

const activityEntrySchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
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
      enum: ['task', 'milestone', 'event', 'announcement', 'certification'],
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

activityEntrySchema.index({ projectId: 1, createdAt: -1 });

export default mongoose.model('ActivityEntry', activityEntrySchema);
