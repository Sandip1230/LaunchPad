import mongoose from 'mongoose';

const lessonSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    content: { type: String, required: true, trim: true, maxlength: 12000 },
    order: { type: Number, required: true, min: 0 },
  },
  { timestamps: false }
);

const courseSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 1200, default: '' },
    lessons: {
      type: [lessonSchema],
      validate: [(lessons) => lessons.length > 0, 'A course needs at least one lesson'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

courseSchema.index({ projectId: 1, createdAt: -1 });

export default mongoose.model('Course', courseSchema);
