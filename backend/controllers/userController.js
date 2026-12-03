import User from '../models/User.js';
import Task from '../models/Task.js';
import { POSTS } from '../utils/posts.js';
import { notifyProjectLead } from '../utils/workspace.js';

// @desc    Get all users (optionally filter by ?post= or ?search=)
// @route   GET /api/users
// @access  Admin
export const getUsers = async (req, res, next) => {
  try {
    const { post, search } = req.query;
    const projectMembers = req.project.members;
    const designationByUser = new Map(projectMembers.map((member) => [member.user.toString(), member]));
    const filter = { role: 'member' };
    if (!req.isWorkspaceOwner) {
      filter._id = { $in: projectMembers.map((member) => member.user) };
    }
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { email: regex }];
    }

    let users = await User.find(filter)
      .select('+profilePhotoToken')
      .sort({ createdAt: -1 })
      .lean();
    users = users.map((user) => {
      const membership = designationByUser.get(user._id.toString());
      return {
        ...user,
        photo: user.profilePhotoToken ? `/api/profile/photos/${user.profilePhotoToken}` : user.photo,
        post: membership?.primaryDesignation || 'Unassigned',
        additionalDesignations: membership?.additionalDesignations || [],
        isProjectMember: Boolean(membership),
        isActive: user.isActive && Boolean(membership?.isActive),
      };
    });
    if (post) {
      users = users.filter(
        (user) => user.post === post || user.additionalDesignations.includes(post)
      );
    }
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
    if (post === 'Lead' && !req.project.lead.equals(req.params.id)) {
      res.status(400);
      throw new Error('Use the project lead transfer control to assign lead access');
    }
    if (post !== 'Lead' && req.project.lead.equals(req.params.id)) {
      res.status(400);
      throw new Error('Transfer project lead access before changing this designation');
    }

    let member = req.project.members.find((entry) => entry.user.toString() === req.params.id);
    const alreadyMember = Boolean(member);
    if (!member && req.isProjectLead) {
      const user = await User.findOne({ _id: req.params.id, role: 'member', isActive: true });
      if (user) {
        req.project.members.push({ user: user._id, primaryDesignation: post });
        await req.project.save();
        member = req.project.members.find((entry) => entry.user.equals(user._id));
      }
    }
    if (!member) {
      res.status(404);
      throw new Error('User not found');
    }

    member.primaryDesignation = post;
    await req.project.save();

    const user = await User.findById(req.params.id).select('+profilePhotoToken').lean();
    if (!user) {
      res.status(404);
      throw new Error('Member account not found');
    }
    if (!alreadyMember) {
      await notifyProjectLead(req, req.project, {
        type: 'member_joined',
        title: 'A member joined your project',
        message: `${user.name} joined ${req.project.name} as ${post}.`,
        link: '/admin#roster',
      });
    }
    res.json({
      success: true,
      message: `Primary designation updated to ${post}`,
      user: {
        ...user,
        photo: user.profilePhotoToken ? `/api/profile/photos/${user.profilePhotoToken}` : user.photo,
        post: member.primaryDesignation,
        additionalDesignations: member.additionalDesignations,
        isProjectMember: true,
        isActive: member.isActive && user.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const assignAdditionalDesignations = async (req, res, next) => {
  try {
    const additionalDesignations = req.body.additionalDesignations;
    if (
      !Array.isArray(additionalDesignations) ||
      additionalDesignations.some(
        (post) => !POSTS.includes(post) || post === 'Unassigned' || post === 'Lead'
      )
    ) {
      res.status(400);
      throw new Error('Provide valid additional designations');
    }

    const member = req.project.members.find(
      (entry) => entry.user.toString() === req.params.id
    );
    if (!member) {
      res.status(404);
      throw new Error('Assign a primary designation before adding additional designations');
    }
    if (additionalDesignations.includes(member.primaryDesignation)) {
      res.status(400);
      throw new Error('The primary designation cannot also be an additional designation');
    }

    member.additionalDesignations = [...new Set(additionalDesignations)];
    await req.project.save();
    res.json({
      success: true,
      message: 'Additional designations updated',
      user: {
        _id: req.params.id,
        post: member.primaryDesignation,
        additionalDesignations: member.additionalDesignations,
      },
    });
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

    if (req.params.id === req.project.lead.toString()) {
      res.status(400);
      throw new Error('The project lead cannot be deactivated from this roster');
    }

    const member = req.project.members.find(
      (entry) => entry.user.toString() === req.params.id
    );
    if (!member && req.isProjectLead) {
      const user = await User.findOne({ _id: req.params.id, role: 'member', isActive: true }).select('_id name');
      if (user) {
        req.project.members.push({ user: user._id, isActive });
        await req.project.save();
        if (isActive) {
          await notifyProjectLead(req, req.project, {
            type: 'member_joined',
            title: 'A member joined your project',
            message: `${user.name} joined ${req.project.name}.`,
            link: '/admin#roster',
          });
        }
        return res.json({
          success: true,
          message: `Project membership ${isActive ? 'activated' : 'paused'}`,
          user: {
            _id: req.params.id,
            isActive,
            post: 'Unassigned',
            additionalDesignations: [],
            isProjectMember: true,
          },
        });
      }
    }
    if (!member) {
      res.status(404);
      throw new Error('User not found');
    }

    const wasActive = member.isActive;
    member.isActive = isActive;
    await req.project.save();
    if (wasActive !== isActive) {
      const user = await User.findById(req.params.id).select('name');
      await notifyProjectLead(req, req.project, {
        type: isActive ? 'member_joined' : 'member_left',
        title: isActive ? 'A member joined your project' : 'A member left your project',
        message: isActive
          ? `${user?.name || 'A member'} rejoined ${req.project.name}.`
          : `${user?.name || 'A member'} left ${req.project.name}.`,
        link: '/admin#roster',
      });
    }

    res.json({
      success: true,
      message: `Project membership ${isActive ? 'activated' : 'paused'}`,
      user: {
        _id: req.params.id,
        isActive,
        post: member.primaryDesignation,
        additionalDesignations: member.additionalDesignations,
        isProjectMember: true,
      },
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
    if (req.params.id === req.project.lead.toString()) {
      res.status(400);
      throw new Error('Assign another project lead before removing the current lead');
    }
    const member = req.project.members.find(
      (entry) => entry.user.toString() === req.params.id
    );
    if (!member && req.isProjectLead) {
      const user = await User.findOne({ _id: req.params.id, role: 'member' }).select('_id');
      if (user) {
        return res.json({ success: true, message: 'Member is not assigned to this project' });
      }
    }
    if (!member) {
      res.status(404);
      throw new Error('User not found');
    }

    const user = await User.findById(req.params.id).select('name');
    req.project.members = req.project.members.filter(
      (entry) => entry.user.toString() !== req.params.id
    );
    await req.project.save();
    await Task.updateMany(
      { projectId: req.project._id, assignedTo: req.params.id },
      { $set: { assignedTo: null } }
    );
    await notifyProjectLead(req, req.project, {
      type: 'member_left',
      title: 'A member left your project',
      message: `${user?.name || 'A member'} was removed from ${req.project.name}.`,
      link: '/admin#roster',
    });
    res.json({ success: true, message: 'Member removed from this project' });
  } catch (error) {
    next(error);
  }
};