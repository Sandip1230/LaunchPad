import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { POSTS, ROLES } from '../utils/posts.js';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name must be at most 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    password: {
      type: String,
      required: [function passwordRequired() { return !this.googleId; }, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
      select: false,
    },
    role: {
      type: String,
      enum: ROLES,
      default: 'member',
    },
    // Kept for legacy account data; active designations are stored per project.
    post: {
      type: String,
      enum: POSTS,
      default: 'Unassigned',
    },
    // Google profile photo fallback when no LaunchPad upload exists.
    photo: {
      type: String,
      default: '',
    },
    profilePhotoFileId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      select: false,
    },
    profilePhotoToken: {
      type: String,
      default: '',
      select: false,
    },
    attribution: {
      source: { type: String, maxlength: 160, default: '' },
      medium: { type: String, maxlength: 160, default: '' },
      campaign: { type: String, maxlength: 160, default: '' },
      term: { type: String, maxlength: 160, default: '' },
      content: { type: String, maxlength: 160, default: '' },
    },
    // Legacy project label; active project selection is stored by the client.
    currentProject: {
      type: String,
      default: '',
      trim: true,
      maxlength: 120,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return this.password ? bcrypt.compare(enteredPassword, this.password) : false;
};

const User = mongoose.model('User', userSchema);

export default User;