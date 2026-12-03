import ActivityEntry from '../models/ActivityEntry.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';

export const parseDate = (value, label, { optional = false } = {}) => {
  if ((value === undefined || value === null || value === '') && optional) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    const error = new Error(`${label} must be a valid date`);
    error.status = 400;
    throw error;
  }
  return date;
};

export const recordActivity = (req, { action, entityType, entityId, details = '' }) =>
  ActivityEntry.create({
    projectId: req.project._id,
    actor: req.user._id,
    actorName: req.user.name,
    action,
    entityType,
    entityId,
    details,
  });

export const notifyUsers = async (
  req,
  userIds,
  { type, title, message, link = '', excludeCurrentUser = true }
) => {
  const excludedId = excludeCurrentUser ? req.user._id.toString() : null;
  const recipientIds = [...new Set(userIds.map((id) => id.toString()))].filter(
    (id) => id !== excludedId
  );
  const notifications = recipientIds.map((recipient) => ({
    projectId: req.project._id,
    recipient,
    createdBy: req.user._id,
    type,
    title,
    message,
    link,
  }));

  if (notifications.length) await Notification.insertMany(notifications);
  return notifications.length;
};

export const notifyMembers = async (req, notification) => {
  const memberIds = req.project.members
    .filter((member) => member.isActive)
    .map((member) => member.user);
  const members = await User.find({
    _id: { $in: memberIds },
    role: 'member',
    isActive: true,
  }).select('_id').lean();
  return notifyUsers(
    req,
    members.map((member) => member._id),
    notification
  );
};

export const notifyProjectLead = async (req, project, notification) => {
  const leadId = project.lead?._id || project.lead;
  if (!leadId || leadId.toString() === req.user._id.toString()) return;

  await Notification.create({
    projectId: project._id,
    recipient: leadId,
    createdBy: req.user._id,
    ...notification,
  });
};
