import mongoose from 'mongoose';

const courseProgressSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    completedLessons: {
      type: [mongoose.Schema.Types.ObjectId],
      default: [],
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

courseProgressSchema.index({ course: 1, user: 1 }, { unique: true });

export default mongoose.model('CourseProgress', courseProgressSchema);
