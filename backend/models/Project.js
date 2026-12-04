import mongoose from 'mongoose';
import { POSTS } from '../utils/posts.js';

const memberSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isLead: {
      type: Boolean,
      default: false,
    },
    primaryDesignation: {
      type: String,
      enum: POSTS,
      default: 'Unassigned',
    },
    additionalDesignations: {
      type: [{ type: String, enum: POSTS }],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    certificateAccess: {
      type: String,
      enum: ['', 'view', 'comment', 'edit'],
      default: '',
    },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    lead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    members: {
      type: [memberSchema],
      default: [],
    },
    certificateDefaultAccess: {
      type: String,
      enum: ['view', 'comment', 'edit'],
      default: 'view',
    },
    legacyDataMigratedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

projectSchema.index({ owner: 1, name: 1 }, { unique: true });
projectSchema.index({ 'members.user': 1 });

export default mongoose.model('Project', projectSchema);
