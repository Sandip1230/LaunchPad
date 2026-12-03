import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import { canAccessProject, isProjectLead } from '../middleware/projectAccess.js';
import Project from '../models/Project.js';

const owner = new mongoose.Types.ObjectId();
const lead = new mongoose.Types.ObjectId();
const member = new mongoose.Types.ObjectId();
const other = new mongoose.Types.ObjectId();
const projectId = new mongoose.Types.ObjectId();

const project = new Project({
  _id: projectId,
  name: 'Demo project',
  owner,
  lead,
  members: [
    { user: lead, primaryDesignation: 'Lead', isLead: true },
    { user: member, primaryDesignation: 'Frontend Developer', additionalDesignations: ['QA Engineer'] },
  ],
});

test('project access is limited to its owner and active members', () => {
  assert.equal(canAccessProject(project, owner), true);
  assert.equal(canAccessProject(project, lead), true);
  assert.equal(canAccessProject(project, member), true);
  assert.equal(canAccessProject(project, other), false);
});

test('only the project lead and workspace owner can administer a project', () => {
  assert.equal(isProjectLead(project, owner), true);
  assert.equal(isProjectLead(project, lead), true);
  assert.equal(isProjectLead(project, member), false);
  assert.equal(isProjectLead(project, other), false);
});

test('memberships retain multiple designations without granting lead permissions', async () => {
  assert.deepEqual(project.members[1].additionalDesignations, ['QA Engineer']);
  project.members[1].isActive = false;
  assert.equal(canAccessProject(project, member), false);
});
