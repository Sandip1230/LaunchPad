import mongoose from 'mongoose';
import { parseCertificateUrl } from '../utils/certificationAccess.js';

const certificateCommentSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
  },
  { timestamps: true }
);

const certificationSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    eventName: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    driveUrl: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
      validate: {
        validator: (value) => Boolean(parseCertificateUrl(value)),
        message: 'Provide a valid http:// or https:// Drive or certificate link',
      },
    },
    issuedAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    comments: {
      type: [certificateCommentSchema],
      default: [],
    },
  },
  { timestamps: true }
);

certificationSchema.index({ projectId: 1, createdAt: -1 });

export default mongoose.model('Certification', certificationSchema);
