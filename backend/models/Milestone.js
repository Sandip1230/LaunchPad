import mongoose from 'mongoose';

const milestoneSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Milestone title is required'],
      trim: true,
      maxlength: [120, 'Milestone title must be at most 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Milestone description must be at most 2000 characters'],
      default: '',
    },
    project: {
      type: String,
      trim: true,
      maxlength: [120, 'Project name must be at most 120 characters'],
      default: '',
    },
    dueDate: {
      type: Date,
      required: [true, 'Milestone due date is required'],
    },
    status: {
      type: String,
      enum: ['planned', 'in-progress', 'completed'],
      default: 'planned',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

milestoneSchema.index({ projectId: 1, dueDate: 1, status: 1 });

export default mongoose.model('Milestone', milestoneSchema);
