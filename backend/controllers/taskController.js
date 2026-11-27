import Task from '../models/Task.js';
import User from '../models/User.js';
import { notifyUsers, parseDate, recordActivity } from '../utils/workspace.js';

const taskFields = ['title', 'description', 'project', 'status', 'dueDate', 'assignedTo'];

const normalizeTaskInput = (body) => {
  const input = {};
  for (const field of taskFields) {
    if (Object.hasOwn(body, field)) input[field] = body[field];
  }

  if (Object.hasOwn(input, 'dueDate')) {
    input.dueDate = parseDate(input.dueDate, 'Due date', { optional: true });
  }
  if (Object.hasOwn(input, 'assignedTo') && !input.assignedTo) input.assignedTo = null;
  return input;
};

const requireTaskChanges = (input) => {
  if (!Object.keys(input).length) {
    const error = new Error('Provide at least one task field to update');
    error.status = 400;
    throw error;
  }
};

const validateAssignee = async (assignedTo) => {
  if (!assignedTo) return null;
  const assignee = await User.findOne({
    _id: assignedTo,
    role: 'member',
    isActive: true,
  }).select('_id name');
  if (!assignee) {
    const error = new Error('Choose an active team member for this task');
    error.status = 400;
    throw error;
  }
  return assignee;
};

const populatedTasks = (query) =>
  query.populate('assignedTo', 'name post').populate('createdBy', 'name');

export const getTasks = async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { assignedTo: req.user._id };
    const tasks = await populatedTasks(Task.find(filter).sort({ dueDate: 1, createdAt: -1 }));
    res.json({ success: true, tasks });
  } catch (error) {
    next(error);
  }
};

export const createTask = async (req, res, next) => {
  try {
    const input = normalizeTaskInput(req.body);
    if (input.assignedTo) await validateAssignee(input.assignedTo);
    const task = await Task.create({ ...input, createdBy: req.user._id });
    await recordActivity(req, {
      action: 'created a task',
      entityType: 'task',
      entityId: task._id,
      details: task.title,
    });
    if (input.assignedTo) {
      await notifyUsers(req, [input.assignedTo], {
        type: 'task',
        title: 'A task was assigned to you',
        message: task.title,
        link: '/tasks',
      });
    }

    const populatedTask = await populatedTasks(Task.findById(task._id));
    res.status(201).json({ success: true, task: populatedTask });
  } catch (error) {
    next(error);
  }
};

export const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    const input = normalizeTaskInput(req.body);
    requireTaskChanges(input);
    if (req.user.role !== 'admin') {
      if (task.assignedTo?.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('You can only update tasks assigned to you');
      }
      if (Object.keys(input).some((field) => field !== 'status')) {
        res.status(403);
        throw new Error('Members can only update task status');
      }
    } else if (Object.hasOwn(input, 'assignedTo')) {
      await validateAssignee(input.assignedTo);
    }

    const changedStatus = input.status && input.status !== task.status;
    const changedAssignee =
      req.user.role === 'admin' &&
      Object.hasOwn(input, 'assignedTo') &&
      input.assignedTo?.toString() !== task.assignedTo?.toString();

    Object.assign(task, input);
    await task.save();
    await recordActivity(req, {
      action: changedStatus ? `moved a task to ${task.status}` : 'updated a task',
      entityType: 'task',
      entityId: task._id,
      details: task.title,
    });

    if (changedAssignee && task.assignedTo) {
      await notifyUsers(req, [task.assignedTo], {
        type: 'task',
        title: 'A task was assigned to you',
        message: task.title,
        link: '/tasks',
      });
    }

    const populatedTask = await populatedTasks(Task.findById(task._id));
    res.json({ success: true, task: populatedTask });
  } catch (error) {
    next(error);
  }
};

export const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    await recordActivity(req, {
      action: 'deleted a task',
      entityType: 'task',
      entityId: task._id,
      details: task.title,
    });
    await task.deleteOne();
    res.json({ success: true, message: 'Task deleted' });
  } catch (error) {
    next(error);
  }
};
