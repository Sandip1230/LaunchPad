import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import ActivityEntry from '../models/ActivityEntry.js';
import Announcement from '../models/Announcement.js';
import CalendarEvent from '../models/CalendarEvent.js';
import Milestone from '../models/Milestone.js';
import Notification from '../models/Notification.js';
import Task from '../models/Task.js';
import { notifyProjectLead } from '../utils/workspace.js';

const userId = new mongoose.Types.ObjectId();
const projectId = new mongoose.Types.ObjectId();
const validationError = async (document) => {
  try {
    await document.validate();
    return undefined;
  } catch (error) {
    return error;
  }
};

test('tasks require a title and creator and default to todo', async () => {
  const missingRequired = await validationError(new Task({ projectId, createdBy: userId }));
  assert.ok(missingRequired.errors.title);

  const task = new Task({ projectId, title: 'Build the demo', createdBy: userId });
  assert.equal(task.status, 'todo');
  assert.equal(await validationError(task), undefined);
});

test('milestones require a date and only accept supported progress states', async () => {
  const missingDate = await validationError(new Milestone({ projectId, title: 'Feature freeze', createdBy: userId }));
  assert.ok(missingDate.errors.dueDate);

  const invalidState = await validationError(new Milestone({
    title: 'Feature freeze',
    projectId,
    dueDate: new Date('2026-12-01T12:00:00Z'),
    status: 'blocked',
    createdBy: userId,
  }));
  assert.ok(invalidState.errors.status);
});

test('calendar events require a positive time range', async () => {
  const invalidRange = await validationError(new CalendarEvent({
    title: 'Demo rehearsal',
    projectId,
    startsAt: new Date('2026-12-01T12:00:00Z'),
    endsAt: new Date('2026-12-01T12:00:00Z'),
    createdBy: userId,
  }));
  assert.ok(invalidRange.errors.endsAt);

  const validEvent = await validationError(new CalendarEvent({
    title: 'Demo rehearsal',
    projectId,
    startsAt: new Date('2026-12-01T12:00:00Z'),
    endsAt: new Date('2026-12-01T13:00:00Z'),
    createdBy: userId,
  }));
  assert.equal(validEvent, undefined);
});

test('announcements and activity entries reject missing content and invalid types', async () => {
  const missingMessage = await validationError(new Announcement({
    title: 'Team update',
    projectId,
    createdBy: userId,
  }));
  assert.ok(missingMessage.errors.message);

  const invalidActivity = await validationError(new ActivityEntry({
    projectId,
    actorName: 'Alex',
    action: 'updated',
    entityType: 'profile',
  }));
  assert.ok(invalidActivity.errors.entityType);
});

test('notifications require an owner and supported type', async () => {
  const missingOwner = await validationError(new Notification({
    projectId,
    type: 'announcement',
    title: 'New update',
    message: 'Read the team post',
  }));
  assert.ok(missingOwner.errors.recipient);

  const invalidType = await validationError(new Notification({
    projectId,
    recipient: userId,
    type: 'profile',
    title: 'New update',
    message: 'Read the team post',
  }));
  assert.ok(invalidType.errors.type);
});

test('project messages and membership changes are supported notification types', async () => {
  for (const type of ['team_message', 'lead_message', 'member_joined', 'member_left']) {
    const notification = new Notification({
      projectId,
      recipient: userId,
      type,
      title: 'Team update',
      message: 'A project update',
    });
    assert.equal(await validationError(notification), undefined);
  }

  const oversizedMessage = await validationError(new Notification({
    projectId,
    recipient: userId,
    type: 'team_message',
    title: 'Team update',
    message: 'x'.repeat(4001),
  }));
  assert.ok(oversizedMessage.errors.message);
});

test('membership notifications are delivered to the project lead but not to the acting lead', async () => {
  const originalCreate = Notification.create;
  const records = [];
  Notification.create = async (record) => {
    records.push(record);
    return record;
  };

  try {
    const actorId = new mongoose.Types.ObjectId();
    const leadId = new mongoose.Types.ObjectId();
    const request = { user: { _id: actorId } };
    const project = { _id: projectId, lead: leadId };
    const notification = {
      type: 'member_joined',
      title: 'A member joined your project',
      message: 'Taylor joined LaunchPad.',
    };

    await notifyProjectLead(request, project, notification);
    await notifyProjectLead(request, { ...project, lead: actorId }, notification);

    assert.equal(records.length, 1);
    assert.equal(records[0].projectId, projectId);
    assert.equal(records[0].recipient, leadId);
    assert.equal(records[0].createdBy, actorId);
  } finally {
    Notification.create = originalCreate;
  }
});
