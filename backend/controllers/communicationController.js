import ActivityEntry from '../models/ActivityEntry.js';
import Announcement from '../models/Announcement.js';
import Notification from '../models/Notification.js';
import { collectProjectLeads } from '../utils/leadership.js';
import { notifyMembers, notifyUsers, recordActivity } from '../utils/workspace.js';

const announcementFields = ['title', 'message', 'pinned'];
const pickAnnouncementFields = (body) =>
  Object.fromEntries(
    announcementFields
      .filter((field) => Object.hasOwn(body, field))
      .map((field) => [field, body[field]])
  );

const requireAnnouncementChanges = (input) => {
  if (!Object.keys(input).length) {
    const error = new Error('Provide at least one announcement field to update');
    error.status = 400;
    throw error;
  }
};

export const getActivity = async (req, res, next) => {
  try {
    const entries = await ActivityEntry.find({ projectId: req.project._id })
      .sort({ createdAt: -1 })
      .limit(75)
      .populate('actor', 'name role');
    res.json({ success: true, activity: entries });
  } catch (error) {
    next(error);
  }
};

export const getAnnouncements = async (req, res, next) => {
  try {
    const announcements = await Announcement.find({ projectId: req.project._id })
      .sort({ pinned: -1, createdAt: -1 })
      .limit(100)
      .populate('createdBy', 'name');
    res.json({ success: true, announcements });
  } catch (error) {
    next(error);
  }
};

export const createAnnouncement = async (req, res, next) => {
  try {
    const announcement = await Announcement.create({
      ...pickAnnouncementFields(req.body),
      projectId: req.project._id,
      createdBy: req.user._id,
    });
    await recordActivity(req, {
      action: 'posted an announcement',
      entityType: 'announcement',
      entityId: announcement._id,
      details: announcement.title,
    });
    await notifyMembers(req, {
      type: 'announcement',
      title: 'New team announcement',
      message: announcement.title,
      link: '/announcements',
    });
    const populated = await Announcement.findOne({
      _id: announcement._id,
      projectId: req.project._id,
    }).populate('createdBy', 'name');
    res.status(201).json({ success: true, announcement: populated });
  } catch (error) {
    next(error);
  }
};

export const updateAnnouncement = async (req, res, next) => {
  try {
    const announcement = await Announcement.findOne({
      _id: req.params.id,
      projectId: req.project._id,
    });
    if (!announcement) {
      res.status(404);
      throw new Error('Announcement not found');
    }
    const input = pickAnnouncementFields(req.body);
    requireAnnouncementChanges(input);
    Object.assign(announcement, input);
    await announcement.save();
    await recordActivity(req, {
      action: 'updated an announcement',
      entityType: 'announcement',
      entityId: announcement._id,
      details: announcement.title,
    });
    const populated = await Announcement.findOne({
      _id: announcement._id,
      projectId: req.project._id,
    }).populate('createdBy', 'name');
    res.json({ success: true, announcement: populated });
  } catch (error) {
    next(error);
  }
};

export const deleteAnnouncement = async (req, res, next) => {
  try {
    const announcement = await Announcement.findOne({
      _id: req.params.id,
      projectId: req.project._id,
    });
    if (!announcement) {
      res.status(404);
      throw new Error('Announcement not found');
    }
    await recordActivity(req, {
      action: 'removed an announcement',
      entityType: 'announcement',
      entityId: announcement._id,
      details: announcement.title,
    });
    await announcement.deleteOne();
    res.json({ success: true, message: 'Announcement deleted' });
  } catch (error) {
    next(error);
  }
};

export const getNotifications = async (req, res, next) => {
  try {
    const filter = { projectId: req.project._id, recipient: req.user._id };
    if (req.query.unread === 'true') filter.readAt = null;
    const [notifications, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .limit(100)
        .populate('createdBy', 'name'),
      Notification.countDocuments({ ...filter, readAt: null }),
    ]);
    res.json({ success: true, notifications, unreadCount });
  } catch (error) {
    next(error);
  }
};

export const sendTeamMessage = async (req, res, next) => {
  try {
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';
    if (!title || title.length > 140 || !message || message.length > 4000) {
      res.status(400);
      throw new Error('Provide a title up to 140 characters and a message up to 4,000 characters');
    }

    const recipientCount = await notifyMembers(req, {
      type: 'team_message',
      title,
      message,
    });
    res.status(201).json({ success: true, recipientCount });
  } catch (error) {
    next(error);
  }
};

const loadProjectLeadDirectory = async (req) => {
  await req.project.populate([
    { path: 'lead', select: 'name email photo role isActive +profilePhotoToken' },
    { path: 'owner', select: 'name email photo role isActive +profilePhotoToken' },
    { path: 'members.user', select: 'name email photo role isActive +profilePhotoToken' },
  ]);
  return collectProjectLeads(req.project, { excludeUserId: req.user._id });
};

export const getProjectLeads = async (req, res, next) => {
  try {
    const { allLeads, selectableLeads } = await loadProjectLeadDirectory(req);
    res.json({
      success: true,
      project: req.project.name,
      leads: selectableLeads.map(({ _id, name, photo, post, additionalDesignations, isPrimaryLead }) => ({
        _id,
        name,
        photo,
        post,
        additionalDesignations,
        isPrimaryLead,
      })),
      totalLeadsCount: allLeads.length,
    });
  } catch (error) {
    next(error);
  }
};

export const sendLeadMessage = async (req, res, next) => {
  try {
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';
    if (!title || title.length > 140 || !message || message.length > 4000) {
      res.status(400);
      throw new Error('Provide a subject up to 140 characters and a message up to 4,000 characters');
    }

    const { selectableLeads } = await loadProjectLeadDirectory(req);
    if (!selectableLeads.length) {
      res.status(400);
      throw new Error('There are no other project leads available to message in this project');
    }

    const leadsById = new Map(selectableLeads.map((lead) => [lead._id.toString(), lead]));
    const sendToAll =
      req.body.sendToAll === true ||
      req.body.recipientIds === 'all' ||
      (req.body.sendToAll !== false && req.body.recipientIds === undefined);

    let targetLeads;
    if (sendToAll) {
      targetLeads = selectableLeads;
    } else {
      if (!Array.isArray(req.body.recipientIds) || !req.body.recipientIds.length) {
        res.status(400);
        throw new Error('Select at least one project lead to message');
      }
      const uniqueIds = [...new Set(req.body.recipientIds.map(String))];
      const invalidId = uniqueIds.find((id) => !leadsById.has(id));
      if (invalidId) {
        res.status(400);
        throw new Error('One or more selected recipients are not leads in this project');
      }
      targetLeads = uniqueIds.map((id) => leadsById.get(id));
    }

    const recipientCount = await notifyUsers(
      req,
      targetLeads.map((lead) => lead._id),
      {
        type: 'lead_message',
        title,
        message,
        link: '/notifications',
      }
    );

    res.status(201).json({
      success: true,
      recipientCount,
      recipients: targetLeads.map(({ _id, name, post }) => ({ _id, name, post })),
    });
  } catch (error) {
    next(error);
  }
};

export const markNotificationRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, projectId: req.project._id, recipient: req.user._id },
      { $set: { readAt: new Date() } },
      { new: true }
    ).populate('createdBy', 'name');
    if (!notification) {
      res.status(404);
      throw new Error('Notification not found');
    }
    res.json({ success: true, notification });
  } catch (error) {
    next(error);
  }
};

export const markAllNotificationsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, projectId: req.project._id, readAt: null },
      { $set: { readAt: new Date() } }
    );
    res.json({ success: true, message: 'Notifications marked as read' });
  } catch (error) {
    next(error);
  }
};
