import Project from '../models/Project.js';
import { isConfiguredAdminEmail } from '../utils/googleIdentity.js';
import { hasLeadershipDesignation } from '../utils/leadership.js';

const forbidden = (message) => {
  const error = new Error(message);
  error.status = 403;
  return error;
};

export const isProjectMember = (project, userId) =>
  project.members.some((member) => member.user.equals(userId) && member.isActive);

export const canAccessProject = (project, userId) =>
  project.owner.equals(userId) || isProjectMember(project, userId);

export const isProjectLead = (project, userId) =>
  project.lead.equals(userId) || project.owner.equals(userId);

export const requireActiveProject = async (req, res, next) => {
  try {
    const requestedProjectId = req.get('x-project-id');
    let project;

    if (requestedProjectId) {
      project = await Project.findById(requestedProjectId);
    } else {
      project = await Project.findOne({
        $or: [{ owner: req.user._id }, { 'members.user': req.user._id }],
      }).sort({ createdAt: 1 });
    }

    if (!project) {
      throw forbidden('Select a project you belong to before opening this workspace');
    }

    const isOwner = project.owner.equals(req.user._id);
    const membership = project.members.find(
      (member) => member.user.equals(req.user._id) && member.isActive
    );

    if (!canAccessProject(project, req.user._id)) {
      throw forbidden('You do not have access to this project');
    }

    req.project = project;
    req.projectMembership = membership || null;
    req.isWorkspaceOwner =
      req.user.role === 'admin' &&
      isConfiguredAdminEmail(req.user.email, process.env.ADMIN_EMAIL);
    req.isProjectLead = req.isWorkspaceOwner || isProjectLead(project, req.user._id);
    next();
  } catch (error) {
    next(error);
  }
};

export const projectLeadOnly = (req, res, next) => {
  if (req.isProjectLead) return next();
  next(forbidden('Project lead access required'));
};

export const projectLeadershipOnly = (req, res, next) => {
  if (req.isProjectLead || hasLeadershipDesignation(req.projectMembership)) return next();
  next(forbidden('Project leadership access required'));
};

export const workspaceOwnerOnly = (req, res, next) => {
  if (
    req.user?.role === 'admin' &&
    isConfiguredAdminEmail(req.user.email, process.env.ADMIN_EMAIL)
  ) {
    return next();
  }
  next(forbidden('Workspace owner access required'));
};
