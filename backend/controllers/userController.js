import User from '../models/User.js';
import Notification from '../models/Notification.js';
import Task from '../models/Task.js';
import { POSTS } from '../utils/posts.js';

// @desc    Get all users (optionally filter by ?post= or ?search=)
// @route   GET /api/users
// @access  Admin
export const getUsers = async (req, res, next) => {
  try {
    const { post, search } = req.query;
    const filter = {};

    if (post) filter.post = post;
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const users = await User.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, count: users.length, users });
  } catch (error) {
    next(error);
  }
};

// @desc    Get the list of assignable posts (for the admin dropdown)
// @route   GET /api/users/posts
// @access  Admin
export const getPosts = (req, res) => {
  res.json({ success: true, posts: POSTS });
};

// @desc    Assign a post to a member
// @route   PATCH /api/users/:id/post
// @access  Admin
export const assignPost = async (req, res, next) => {
  try {
    const { post } = req.body;

    if (!post || !POSTS.includes(post)) {
      res.status(400);
      throw new Error(`Invalid post. Allowed: ${POSTS.join(', ')}`);
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    user.post = post;
    await user.save();

    res.json({ success: true, message: `Post updated to ${post}`, user });
  } catch (error) {
    next(error);
  }
};

// @desc    Activate or deactivate a member
// @route   PATCH /api/users/:id/status
// @access  Admin
export const setUserStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      res.status(400);
      throw new Error('isActive must be true or false');
    }

    if (req.params.id === req.user._id.toString()) {
      res.status(400);
      throw new Error('You cannot change your own status');
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    user.isActive = isActive;
    await user.save();

    res.json({
      success: true,
      message: `User ${isActive ? 'activated' : 'deactivated'}`,
      user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a member
// @route   DELETE /api/users/:id
// @access  Admin
export const deleteUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      res.status(400);
      throw new Error('You cannot delete your own account');
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    await Task.updateMany({ assignedTo: user._id }, { $set: { assignedTo: null } });
    await Notification.deleteMany({ recipient: user._id });
    await user.deleteOne();
    res.json({ success: true, message: 'User deleted' });
  } catch (error) {
    next(error);
  }
};