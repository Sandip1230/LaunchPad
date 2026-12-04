import User from '../models/User.js';
import Project from '../models/Project.js';
import ActivityEntry from '../models/ActivityEntry.js';
import Announcement from '../models/Announcement.js';
import CalendarEvent from '../models/CalendarEvent.js';
import Milestone from '../models/Milestone.js';
import Notification from '../models/Notification.js';
import Task from '../models/Task.js';
import { POSTS } from '../utils/posts.js';
import { isConfiguredAdminEmail } from '../utils/googleIdentity.js';
import { getEffectiveCertificateAccess } from '../utils/certificationAccess.js';
import { hasLeadershipDesignation } from '../utils/leadership.js';
import { notifyProjectLead } from '../utils/workspace.js';

const getDefaultProject = async (owner) => {
  let project = await Project.findOne({ owner: owner._id });
  if (!project) {
    const members = await User.find({ role: 'member', isActive: true }).select('_id post');
    try {
      project = await Project.create({
        name: 'LaunchPad',
        owner: owner._id,
        lead: owner._id,
        members: members.map((member) => ({
          user: member._id,
          primaryDesignation: POSTS.includes(member.post) ? member.post : 'Unassigned',
        })),
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
      project = await Project.findOne({ owner: owner._id });
    }
  }

  if (!project.legacyDataMigratedAt) {
    const legacyUsers = await User.find({
      role: 'member',
      isActive: true,
      createdAt: { $lte: project.createdAt },
    }).select('_id post');
    const currentMemberIds = new Set(project.members.map((member) => member.user.toString()));
    const missingLegacyMembers = legacyUsers
      .filter((member) => !currentMemberIds.has(member._id.toString()))
      .map((member) => ({
        user: member._id,
        primaryDesignation: POSTS.includes(member.post) ? member.post : 'Unassigned',
      }));
    project.members.push(...missingLegacyMembers);

    const legacyRecords = { $or: [{ projectId: { $exists: false } }, { projectId: null }] };
    await Promise.all([
      Task.updateMany(legacyRecords, { $set: { projectId: project._id } }),
      Milestone.updateMany(legacyRecords, { $set: { projectId: project._id } }),
      CalendarEvent.updateMany(legacyRecords, { $set: { projectId: project._id } }),
      Announcement.updateMany(legacyRecords, { $set: { projectId: project._id } }),
      ActivityEntry.updateMany(legacyRecords, { $set: { projectId: project._id } }),
      Notification.updateMany(legacyRecords, { $set: { projectId: project._id } }),
    ]);

    project.legacyDataMigratedAt = new Date();
    await project.save();
  }

  return project;
};

const findManagedProject = async (req, projectId) => {
  const project = await Project.findById(projectId);
  if (!project) {
    const error = new Error('Project not found');
    error.status = 404;
    throw error;
  }
  if (!project.owner.equals(req.user._id) && !project.lead.equals(req.user._id)) {
    const error = new Error('Only this project’s lead or the workspace owner can manage it');
    error.status = 403;
    throw error;
  }
  return project;
};

export const getProjects = async (req, res, next) => {
  try {
    if (
      req.user.role === 'admin' &&
      isConfiguredAdminEmail(req.user.email, process.env.ADMIN_EMAIL)
    ) {
      await getDefaultProject(req.user);
    }

    const projects = await Project.find({
      $or: [{ owner: req.user._id }, { 'members.user': req.user._id }],
    })
      .populate('lead', 'name email photo')
      .sort({ createdAt: 1 });
    res.json({
      success: true,
      projects: projects.map((project) => {
        const membership = project.members.find(
          (member) => member.user.equals(req.user._id) && member.isActive
        );
        return {
          _id: project._id,
          name: project.name,
          description: project.description,
          lead: project.lead,
          memberCount: project.members.filter((member) => member.isActive).length,
          primaryDesignation: membership?.primaryDesignation || '',
          additionalDesignations: membership?.additionalDesignations || [],
          isLead: project.lead._id.equals(req.user._id),
          isOwner: project.owner.equals(req.user._id),
          canSendTeamMessages:
            project.lead._id.equals(req.user._id) ||
            project.owner.equals(req.user._id) ||
            hasLeadershipDesignation(membership),
          certificateDefaultAccess: project.certificateDefaultAccess || 'view',
          certificateAccess: getEffectiveCertificateAccess({
            isProjectLead:
              project.lead._id.equals(req.user._id) || project.owner.equals(req.user._id),
            project,
            membership,
          }),
        };
      }),
    });
  } catch (error) {
    next(error);
  }
};

export const createProject = async (req, res, next) => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const leadEmail =
      typeof req.body.leadEmail === 'string' ? req.body.leadEmail.trim().toLowerCase() : '';
    if (!name || !leadEmail) {
      res.status(400);
      throw new Error('Project name and lead email are required');
    }

    const lead = await User.findOne({ email: leadEmail, role: 'member', isActive: true }).select(
      '_id'
    );
    if (!lead) {
      res.status(400);
      throw new Error('The project lead must have an active member account first');
    }

    const project = await Project.create({
      name,
      description: typeof req.body.description === 'string' ? req.body.description.trim() : '',
      owner: req.user._id,
      lead: lead._id,
      members: [{ user: lead._id, primaryDesignation: 'Lead', isLead: true }],
    });
    res.status(201).json({
      success: true,
      project: {
        _id: project._id,
        name: project.name,
        description: project.description,
        lead: { _id: lead._id, email: leadEmail },
        memberCount: 1,
        primaryDesignation: 'Lead',
        additionalDesignations: [],
        isLead: false,
        isOwner: true,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateProject = async (req, res, next) => {
  try {
    const project = await findManagedProject(req, req.params.projectId);
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name || name.length > 120) {
      res.status(400);
      throw new Error('Project name must be between 1 and 120 characters');
    }

    project.name = name;
    try {
      await project.save();
    } catch (error) {
      if (error.code === 11000) {
        res.status(409);
        throw new Error('You already have a project with that name');
      }
      throw error;
    }

    res.json({
      success: true,
      project: { _id: project._id, name: project.name, description: project.description },
    });
  } catch (error) {
    next(error);
  }
};

export const getProjectMembers = async (req, res, next) => {
  try {
    const project = await findManagedProject(req, req.params.projectId);
    await project.populate('members.user', 'name email photo role isActive +profilePhotoToken');
    const members = project.members
      .filter((member) => member.user?.role === 'member')
      .map((member) => ({
        ...member.user.toObject(),
        photo: member.user.profilePhotoToken
          ? `/api/profile/photos/${member.user.profilePhotoToken}`
          : member.user.photo,
        post: member.primaryDesignation,
        additionalDesignations: member.additionalDesignations,
        isActive: member.isActive && member.user.isActive,
      }));
    res.json({ success: true, members, project: { _id: project._id, name: project.name } });
  } catch (error) {
    next(error);
  }
};

export const addProjectMember = async (req, res, next) => {
  try {
    const project = await findManagedProject(req, req.params.projectId);
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const primaryDesignation = req.body.primaryDesignation || 'Unassigned';
    const additionalDesignations = req.body.additionalDesignations || [];

    if (!email || !POSTS.includes(primaryDesignation) || !Array.isArray(additionalDesignations)) {
      res.status(400);
      throw new Error('Provide a member email, valid primary designation, and designation list');
    }
    if (
      additionalDesignations.some((designation) => !POSTS.includes(designation)) ||
      additionalDesignations.includes(primaryDesignation)
    ) {
      res.status(400);
      throw new Error('Additional designations must be valid and different from the primary designation');
    }

    const user = await User.findOne({ email, role: 'member', isActive: true });
    if (!user) {
      res.status(404);
      throw new Error('An active member account with that email was not found');
    }
    if (project.lead.equals(user._id) && primaryDesignation !== 'Lead') {
      res.status(400);
      throw new Error('Transfer project lead access before changing this designation');
    }
    if (primaryDesignation === 'Lead' && !project.lead.equals(user._id)) {
      res.status(400);
      throw new Error('Use the project lead transfer control to assign lead access');
    }
    const existing = project.members.find((member) => member.user.equals(user._id));
    const wasActive = Boolean(existing?.isActive);
    if (existing) {
      existing.primaryDesignation = primaryDesignation;
      existing.additionalDesignations = [...new Set(additionalDesignations)];
      existing.isActive = true;
    } else {
      project.members.push({
        user: user._id,
        primaryDesignation,
        additionalDesignations: [...new Set(additionalDesignations)],
      });
    }
    await project.save();
    if (!wasActive) {
      await notifyProjectLead(req, project, {
        type: 'member_joined',
        title: 'A member joined your project',
        message: `${user.name} joined ${project.name} as ${primaryDesignation}.`,
        link: '/admin#roster',
      });
    }
    res.json({ success: true, message: 'Project membership saved' });
  } catch (error) {
    next(error);
  }
};

export const changeProjectLead = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.projectId);
    if (!project) {
      res.status(404);
      throw new Error('Project not found');
    }

    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const nextLead = await User.findOne({ email, role: 'member', isActive: true }).select('_id');
    if (!nextLead) {
      res.status(404);
      throw new Error('An active member account with that email was not found');
    }

    if (project.lead.equals(nextLead._id)) {
      return res.json({ success: true, message: 'That member is already the project lead' });
    }

    const oldLead = project.members.find((member) => member.user.equals(project.lead));
    if (oldLead) {
      oldLead.isLead = false;
      if (oldLead.primaryDesignation === 'Lead') oldLead.primaryDesignation = 'Co-Lead';
    }
    let newLead = project.members.find((member) => member.user.equals(nextLead._id));
    if (!newLead) {
      project.members.push({ user: nextLead._id, primaryDesignation: 'Lead', isLead: true });
      newLead = project.members[project.members.length - 1];
    } else if (
      newLead.primaryDesignation !== 'Unassigned' &&
      newLead.primaryDesignation !== 'Lead'
    ) {
      newLead.additionalDesignations = [
        ...new Set([...newLead.additionalDesignations, newLead.primaryDesignation]),
      ];
    }
    newLead.isLead = true;
    newLead.isActive = true;
    newLead.primaryDesignation = 'Lead';
    newLead.additionalDesignations = newLead.additionalDesignations.filter(
      (designation) => designation !== 'Lead'
    );
    project.lead = nextLead._id;
    await project.save();

    res.json({ success: true, message: 'Project lead updated' });
  } catch (error) {
    next(error);
  }
};

export const removeProjectMember = async (req, res, next) => {
  try {
    const project = await findManagedProject(req, req.params.projectId);
    if (project.lead.equals(req.params.userId)) {
      res.status(400);
      throw new Error('Assign another project lead before removing the current lead');
    }
    const member = project.members.find((entry) => entry.user.equals(req.params.userId));
    if (!member) {
      res.status(404);
      throw new Error('Project member not found');
    }
    const user = await User.findById(req.params.userId).select('name');
    project.members = project.members.filter(
      (member) => !member.user.equals(req.params.userId)
    );
    await project.save();
    await Task.updateMany(
      { projectId: project._id, assignedTo: req.params.userId },
      { $set: { assignedTo: null } }
    );
    await notifyProjectLead(req, project, {
      type: 'member_left',
      title: 'A member left your project',
      message: `${user?.name || 'A member'} was removed from ${project.name}.`,
      link: '/admin#roster',
    });
    res.json({ success: true, message: 'Member removed from this project' });
  } catch (error) {
    next(error);
  }
};
