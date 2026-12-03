import CalendarEvent from '../models/CalendarEvent.js';
import Milestone from '../models/Milestone.js';
import { notifyMembers, parseDate, recordActivity } from '../utils/workspace.js';

const milestoneFields = ['title', 'description', 'project', 'dueDate', 'status'];
const eventFields = ['title', 'description', 'startsAt', 'endsAt', 'allDay', 'type', 'location'];

const pickFields = (body, fields) =>
  Object.fromEntries(fields.filter((field) => Object.hasOwn(body, field)).map((field) => [field, body[field]]));

const normalizeMilestone = (body) => {
  const input = pickFields(body, milestoneFields);
  if (Object.hasOwn(input, 'dueDate')) input.dueDate = parseDate(input.dueDate, 'Due date');
  return input;
};

const requireChanges = (input, label) => {
  if (!Object.keys(input).length) {
    const error = new Error(`Provide at least one ${label} field to update`);
    error.status = 400;
    throw error;
  }
};

const normalizeEvent = (body) => {
  const input = pickFields(body, eventFields);
  if (Object.hasOwn(input, 'startsAt')) input.startsAt = parseDate(input.startsAt, 'Start date');
  if (Object.hasOwn(input, 'endsAt')) input.endsAt = parseDate(input.endsAt, 'End date');
  return input;
};

const validateEventRange = ({ startsAt, endsAt }) => {
  if (startsAt && endsAt && endsAt <= startsAt) {
    const error = new Error('Event end must be after its start');
    error.status = 400;
    throw error;
  }
};

export const getMilestones = async (req, res, next) => {
  try {
    const milestones = await Milestone.find({ projectId: req.project._id })
      .populate('createdBy', 'name')
      .sort({ dueDate: 1 });
    res.json({ success: true, milestones });
  } catch (error) {
    next(error);
  }
};

export const createMilestone = async (req, res, next) => {
  try {
    const input = normalizeMilestone(req.body);
    const milestone = await Milestone.create({
      ...input,
      projectId: req.project._id,
      createdBy: req.user._id,
    });
    await recordActivity(req, {
      action: 'added a milestone',
      entityType: 'milestone',
      entityId: milestone._id,
      details: milestone.title,
    });
    await notifyMembers(req, {
      type: 'milestone',
      title: 'A team milestone was added',
      message: milestone.title,
      link: '/milestones',
    });
    res.status(201).json({ success: true, milestone });
  } catch (error) {
    next(error);
  }
};

export const updateMilestone = async (req, res, next) => {
  try {
    const milestone = await Milestone.findOne({
      _id: req.params.id,
      projectId: req.project._id,
    });
    if (!milestone) {
      res.status(404);
      throw new Error('Milestone not found');
    }
    const input = normalizeMilestone(req.body);
    requireChanges(input, 'milestone');
    Object.assign(milestone, input);
    await milestone.save();
    await recordActivity(req, {
      action: 'updated a milestone',
      entityType: 'milestone',
      entityId: milestone._id,
      details: milestone.title,
    });
    res.json({ success: true, milestone });
  } catch (error) {
    next(error);
  }
};

export const deleteMilestone = async (req, res, next) => {
  try {
    const milestone = await Milestone.findOne({
      _id: req.params.id,
      projectId: req.project._id,
    });
    if (!milestone) {
      res.status(404);
      throw new Error('Milestone not found');
    }
    await recordActivity(req, {
      action: 'removed a milestone',
      entityType: 'milestone',
      entityId: milestone._id,
      details: milestone.title,
    });
    await milestone.deleteOne();
    res.json({ success: true, message: 'Milestone deleted' });
  } catch (error) {
    next(error);
  }
};

export const getCalendarEvents = async (req, res, next) => {
  try {
    const filter = { projectId: req.project._id };
    if (req.query.from || req.query.to) {
      if (req.query.to) {
        filter.startsAt = { $lte: parseDate(req.query.to, 'To date') };
      }
      if (req.query.from) {
        filter.endsAt = { $gte: parseDate(req.query.from, 'From date') };
      }
    }
    const events = await CalendarEvent.find(filter)
      .populate('createdBy', 'name')
      .sort({ startsAt: 1 })
      .limit(250);
    res.json({ success: true, events });
  } catch (error) {
    next(error);
  }
};

export const createCalendarEvent = async (req, res, next) => {
  try {
    const input = normalizeEvent(req.body);
    validateEventRange(input);
    const event = await CalendarEvent.create({
      ...input,
      projectId: req.project._id,
      createdBy: req.user._id,
    });
    await recordActivity(req, {
      action: 'scheduled a calendar event',
      entityType: 'event',
      entityId: event._id,
      details: event.title,
    });
    await notifyMembers(req, {
      type: 'event',
      title: 'A team event was scheduled',
      message: event.title,
      link: '/calendar',
    });
    res.status(201).json({ success: true, event });
  } catch (error) {
    next(error);
  }
};

export const updateCalendarEvent = async (req, res, next) => {
  try {
    const event = await CalendarEvent.findOne({
      _id: req.params.id,
      projectId: req.project._id,
    });
    if (!event) {
      res.status(404);
      throw new Error('Calendar event not found');
    }
    const input = normalizeEvent(req.body);
    requireChanges(input, 'event');
    validateEventRange({
      startsAt: input.startsAt || event.startsAt,
      endsAt: input.endsAt || event.endsAt,
    });
    Object.assign(event, input);
    await event.save();
    await recordActivity(req, {
      action: 'updated a calendar event',
      entityType: 'event',
      entityId: event._id,
      details: event.title,
    });
    res.json({ success: true, event });
  } catch (error) {
    next(error);
  }
};

export const deleteCalendarEvent = async (req, res, next) => {
  try {
    const event = await CalendarEvent.findOne({
      _id: req.params.id,
      projectId: req.project._id,
    });
    if (!event) {
      res.status(404);
      throw new Error('Calendar event not found');
    }
    await recordActivity(req, {
      action: 'cancelled a calendar event',
      entityType: 'event',
      entityId: event._id,
      details: event.title,
    });
    await event.deleteOne();
    res.json({ success: true, message: 'Calendar event deleted' });
  } catch (error) {
    next(error);
  }
};
