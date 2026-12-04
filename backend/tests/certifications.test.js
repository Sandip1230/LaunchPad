import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import Certification from '../models/Certification.js';
import Notification from '../models/Notification.js';
import { sendLeadMessage } from '../controllers/communicationController.js';
import {
  canCommentCertificates,
  canEditCertificates,
  getEffectiveCertificateAccess,
  parseCertificateUrl,
} from '../utils/certificationAccess.js';
import { collectProjectLeads } from '../utils/leadership.js';

const projectId = new mongoose.Types.ObjectId();
const userId = new mongoose.Types.ObjectId();

const validationError = async (document) => {
  try {
    await document.validate();
    return undefined;
  } catch (error) {
    return error;
  }
};

test('certifications require a title and a safe http(s) Drive or certificate URL', async () => {
  const missingTitle = await validationError(
    new Certification({
      projectId,
      driveUrl: 'https://drive.google.com/file/d/abc123/view',
      uploadedBy: userId,
    })
  );
  assert.ok(missingTitle.errors.title);

  const unsafeUrl = await validationError(
    new Certification({
      projectId,
      title: 'Hackathon Winner',
      driveUrl: 'javascript:alert(1)',
      uploadedBy: userId,
    })
  );
  assert.ok(unsafeUrl.errors.driveUrl);
  assert.equal(parseCertificateUrl('javascript:alert(1)'), null);

  const valid = new Certification({
    projectId,
    title: 'Smart India Hackathon 2026',
    eventName: 'SIH 2026',
    driveUrl: 'https://drive.google.com/file/d/abc123/view',
    uploadedBy: userId,
    comments: [{ author: userId, authorName: 'Sandip', text: 'Verified Drive link' }],
  });
  assert.equal(await validationError(valid), undefined);
});

test('certificate access resolves lead full control, per-member override, and project default', () => {
  const project = { certificateDefaultAccess: 'view' };

  assert.equal(
    getEffectiveCertificateAccess({ isProjectLead: true, project, membership: null }),
    'edit'
  );
  assert.equal(
    getEffectiveCertificateAccess({
      isProjectLead: false,
      project,
      membership: { certificateAccess: '' },
    }),
    'view'
  );
  assert.equal(
    getEffectiveCertificateAccess({
      isProjectLead: false,
      project,
      membership: { certificateAccess: 'comment' },
    }),
    'comment'
  );
  assert.equal(
    getEffectiveCertificateAccess({
      isProjectLead: false,
      project: { certificateDefaultAccess: 'edit' },
      membership: { certificateAccess: 'view' },
    }),
    'view'
  );

  assert.equal(canCommentCertificates('view'), false);
  assert.equal(canCommentCertificates('comment'), true);
  assert.equal(canCommentCertificates('edit'), true);
  assert.equal(canEditCertificates('comment'), false);
  assert.equal(canEditCertificates('edit'), true);
});

test('collectProjectLeads gathers primary lead, owner, and leadership members in order', () => {
  const ownerId = new mongoose.Types.ObjectId();
  const leadId = new mongoose.Types.ObjectId();
  const coLeadId = new mongoose.Types.ObjectId();
  const techLeadId = new mongoose.Types.ObjectId();
  const devId = new mongoose.Types.ObjectId();

  const project = {
    owner: { _id: ownerId, name: 'Workspace Owner', email: 'owner@test.dev', isActive: true },
    lead: { _id: leadId, name: 'Primary Lead', email: 'lead@test.dev', isActive: true },
    members: [
      {
        user: { _id: leadId, name: 'Primary Lead', email: 'lead@test.dev', isActive: true },
        isLead: true,
        isActive: true,
        primaryDesignation: 'Lead',
        additionalDesignations: [],
      },
      {
        user: { _id: coLeadId, name: 'Aarav CoLead', email: 'aarav@test.dev', isActive: true },
        isLead: false,
        isActive: true,
        primaryDesignation: 'Co-Lead',
        additionalDesignations: [],
      },
      {
        user: { _id: techLeadId, name: 'Maya TechLead', email: 'maya@test.dev', isActive: true },
        isLead: false,
        isActive: true,
        primaryDesignation: 'Technical Lead',
        additionalDesignations: [],
      },
      {
        user: { _id: devId, name: 'Regular Dev', email: 'dev@test.dev', isActive: true },
        isLead: false,
        isActive: true,
        primaryDesignation: 'Frontend Developer',
        additionalDesignations: [],
      },
    ],
  };

  const { allLeads, selectableLeads } = collectProjectLeads(project, { excludeUserId: devId });
  assert.equal(allLeads.length, 4);
  assert.equal(selectableLeads.length, 4);
  assert.equal(selectableLeads[0]._id.toString(), leadId.toString());
  assert.equal(selectableLeads[0].isPrimaryLead, true);
  assert.equal(selectableLeads.some((item) => item._id.toString() === devId.toString()), false);

  const excludingSelf = collectProjectLeads(project, { excludeUserId: leadId });
  assert.equal(excludingSelf.selectableLeads.length, 3);
  assert.equal(
    excludingSelf.selectableLeads.some((item) => item._id.toString() === leadId.toString()),
    false
  );
});

test('sendLeadMessage supports all leads, single lead, multiple leads, and rejects non-leads', async () => {
  const leadA = new mongoose.Types.ObjectId();
  const leadB = new mongoose.Types.ObjectId();
  const memberSender = new mongoose.Types.ObjectId();
  const randomNonLead = new mongoose.Types.ObjectId();

  const inserted = [];
  const originalInsertMany = Notification.insertMany;
  Notification.insertMany = async (docs) => {
    inserted.push(...docs);
    return docs;
  };

  const buildReq = (body) => ({
    user: { _id: memberSender, name: 'Member Sender' },
    project: {
      _id: projectId,
      name: 'LaunchPad',
      owner: { _id: leadA, name: 'Lead A', email: 'a@test.dev', isActive: true },
      lead: { _id: leadA, name: 'Lead A', email: 'a@test.dev', isActive: true },
      members: [
        {
          user: { _id: leadA, name: 'Lead A', email: 'a@test.dev', isActive: true },
          isLead: true,
          isActive: true,
          primaryDesignation: 'Lead',
          additionalDesignations: [],
        },
        {
          user: { _id: leadB, name: 'Lead B', email: 'b@test.dev', isActive: true },
          isLead: false,
          isActive: true,
          primaryDesignation: 'Co-Lead',
          additionalDesignations: [],
        },
      ],
      populate: async () => {},
    },
    body,
  });

  const runController = (body) =>
    new Promise((resolve) => {
      const res = {
        statusCode: 200,
        status(code) {
          this.statusCode = code;
          return this;
        },
        json(payload) {
          resolve({ status: this.statusCode, payload, error: null });
        },
      };
      sendLeadMessage(buildReq(body), res, (error) => {
        resolve({ status: res.statusCode, payload: null, error });
      });
    });

  try {
    const allRes = await runController({
      title: 'Need feedback',
      message: 'Please review the demo video.',
      sendToAll: true,
    });
    assert.equal(allRes.error, null);
    assert.equal(allRes.status, 201);
    assert.equal(allRes.payload.recipientCount, 2);
    assert.equal(inserted.length, 2);
    assert.equal(inserted[0].type, 'lead_message');

    inserted.length = 0;
    const singleRes = await runController({
      title: 'Quick question',
      message: 'Checking API spec.',
      sendToAll: false,
      recipientIds: [leadB.toString()],
    });
    assert.equal(singleRes.error, null);
    assert.equal(singleRes.payload.recipientCount, 1);
    assert.equal(inserted[0].recipient, leadB.toString());

    const invalidRes = await runController({
      title: 'Invalid recipient',
      message: 'Should fail.',
      sendToAll: false,
      recipientIds: [randomNonLead.toString()],
    });
    assert.ok(invalidRes.error);
    assert.equal(invalidRes.status, 400);
  } finally {
    Notification.insertMany = originalInsertMany;
  }
});
