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

const validateAssignee = async (assignedTo, project) => {
  if (!assignedTo) return null;
  const isProjectMember = project.members.some(
    (member) => member.user.equals(assignedTo) && member.isActive
  );
  if (!isProjectMember) {
    const error = new Error('Choose an active member of this project for the task');
    error.status = 400;
    throw error;
  }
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

const populatedTasks = async (query, project) => {
  const tasks = await query.populate('assignedTo', 'name').populate('createdBy', 'name');
  const designationByUser = new Map(
    project.members.map((member) => [member.user.toString(), member.primaryDesignation])
  );
  return tasks.map((task) => {
    const result = task.toObject();
    if (task.assignedTo) {
      result.assignedTo = {
        ...task.assignedTo.toObject(),
        post: designationByUser.get(task.assignedTo._id.toString()) || 'Unassigned',
      };
    }
    return result;
  });
};

export const getTasks = async (req, res, next) => {
  try {
    const filter = { projectId: req.project._id };
    if (!req.isProjectLead) filter.assignedTo = req.user._id;
    const tasks = await populatedTasks(
      Task.find(filter).sort({ dueDate: 1, createdAt: -1 }),
      req.project
    );
    res.json({ success: true, tasks });
  } catch (error) {
    next(error);
  }
};

export const createTask = async (req, res, next) => {
  try {
    const input = normalizeTaskInput(req.body);
    if (input.assignedTo) await validateAssignee(input.assignedTo, req.project);
    const task = await Task.create({
      ...input,
      projectId: req.project._id,
      createdBy: req.user._id,
    });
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

    const populatedTask = await populatedTasks(Task.findById(task._id), req.project);
    res.status(201).json({ success: true, task: populatedTask });
  } catch (error) {
    next(error);
  }
};

export const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, projectId: req.project._id });
    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    const input = normalizeTaskInput(req.body);
    requireTaskChanges(input);
    if (!req.isProjectLead) {
      if (task.assignedTo?.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('You can only update tasks assigned to you');
      }
      if (Object.keys(input).some((field) => field !== 'status')) {
        res.status(403);
        throw new Error('Members can only update task status');
      }
    } else if (Object.hasOwn(input, 'assignedTo')) {
      await validateAssignee(input.assignedTo, req.project);
    }

    const changedStatus = input.status && input.status !== task.status;
    const changedAssignee =
      req.isProjectLead &&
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

    const populatedTask = await populatedTasks(Task.findById(task._id), req.project);
    res.json({ success: true, task: populatedTask });
  } catch (error) {
    next(error);
  }
};

export const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, projectId: req.project._id });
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
