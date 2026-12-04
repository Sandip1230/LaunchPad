import Certification from '../models/Certification.js';
import {
  CERTIFICATE_ACCESS_LEVELS,
  canCommentCertificates,
  canEditCertificates,
  getEffectiveCertificateAccess,
  isValidCertificateAccess,
  parseCertificateUrl,
} from '../utils/certificationAccess.js';
import { parseDate, recordActivity } from '../utils/workspace.js';

const formatUserRef = (user) => {
  if (!user) return null;
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    photo: user.profilePhotoToken
      ? `/api/profile/photos/${user.profilePhotoToken}`
      : user.photo || '',
  };
};

const formatCertification = (doc) => {
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    _id: plain._id,
    projectId: plain.projectId,
    title: plain.title,
    eventName: plain.eventName || '',
    driveUrl: plain.driveUrl,
    issuedAt: plain.issuedAt || null,
    notes: plain.notes || '',
    uploadedBy: formatUserRef(plain.uploadedBy),
    comments: (plain.comments || []).map((comment) => ({
      _id: comment._id,
      author: comment.author?._id
        ? { _id: comment.author._id, name: comment.author.name }
        : { _id: comment.author, name: comment.authorName },
      authorName: comment.author?.name || comment.authorName,
      text: comment.text,
      createdAt: comment.createdAt,
    })),
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
};

const buildAccessInfo = (req) => {
  const defaultAccess = req.project.certificateDefaultAccess || 'view';
  const level = getEffectiveCertificateAccess({
    isProjectLead: req.isProjectLead,
    project: req.project,
    membership: req.projectMembership,
  });
  return {
    level,
    defaultAccess,
    isLead: req.isProjectLead,
    canUpload: true,
    canComment: req.isProjectLead || canCommentCertificates(level),
    canEdit: req.isProjectLead || canEditCertificates(level),
    canRemoveAny: req.isProjectLead,
    canManageAccess: req.isProjectLead,
  };
};

const buildMemberPermissions = async (project) => {
  await project.populate('members.user', 'name email photo role isActive +profilePhotoToken');
  const defaultAccess = project.certificateDefaultAccess || 'view';
  return project.members
    .filter((member) => member.isActive && member.user?.isActive && member.user.role === 'member')
    .filter((member) => !project.lead.equals(member.user._id))
    .map((member) => ({
      _id: member.user._id,
      name: member.user.name,
      email: member.user.email,
      photo: member.user.profilePhotoToken
        ? `/api/profile/photos/${member.user.profilePhotoToken}`
        : member.user.photo || '',
      post: member.primaryDesignation,
      access: member.certificateAccess || '',
      effectiveAccess: member.certificateAccess || defaultAccess,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
};

const populateCertification = (id, projectId) =>
  Certification.findOne({ _id: id, projectId })
    .populate('uploadedBy', 'name email photo +profilePhotoToken')
    .populate('comments.author', 'name');

export const getCertifications = async (req, res, next) => {
  try {
    const [records, memberPermissions] = await Promise.all([
      Certification.find({ projectId: req.project._id })
        .sort({ createdAt: -1 })
        .populate('uploadedBy', 'name email photo +profilePhotoToken')
        .populate('comments.author', 'name'),
      req.isProjectLead ? buildMemberPermissions(req.project) : Promise.resolve([]),
    ]);

    res.json({
      success: true,
      certifications: records.map(formatCertification),
      access: buildAccessInfo(req),
      memberPermissions,
    });
  } catch (error) {
    next(error);
  }
};

export const createCertification = async (req, res, next) => {
  try {
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const eventName = typeof req.body.eventName === 'string' ? req.body.eventName.trim() : '';
    const notes = typeof req.body.notes === 'string' ? req.body.notes.trim() : '';
    const driveUrl = parseCertificateUrl(req.body.driveUrl);

    if (!title || title.length > 160) {
      res.status(400);
      throw new Error('Provide a certificate title up to 160 characters');
    }
    if (!driveUrl) {
      res.status(400);
      throw new Error('Provide a valid http:// or https:// Google Drive or certificate link');
    }
    if (eventName.length > 160) {
      res.status(400);
      throw new Error('Event or hackathon name must be 160 characters or fewer');
    }
    if (notes.length > 1000) {
      res.status(400);
      throw new Error('Notes must be 1,000 characters or fewer');
    }

    const issuedAt = parseDate(req.body.issuedAt, 'Issue date', { optional: true });

    const created = await Certification.create({
      projectId: req.project._id,
      title,
      eventName,
      driveUrl,
      issuedAt,
      notes,
      uploadedBy: req.user._id,
    });

    await recordActivity(req, {
      action: 'uploaded a certificate',
      entityType: 'certification',
      entityId: created._id,
      details: created.title,
    });

    const populated = await populateCertification(created._id, req.project._id);
    res.status(201).json({
      success: true,
      certification: formatCertification(populated),
    });
  } catch (error) {
    next(error);
  }
};

export const updateCertification = async (req, res, next) => {
  try {
    const access = buildAccessInfo(req);
    if (!access.canEdit) {
      res.status(403);
      throw new Error('Edit access is required to update certificates. Ask your project lead to grant Edit access.');
    }

    const record = await Certification.findOne({
      _id: req.params.id,
      projectId: req.project._id,
    });
    if (!record) {
      res.status(404);
      throw new Error('Certificate not found in this project');
    }

    let changed = false;
    if (Object.hasOwn(req.body, 'title')) {
      const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
      if (!title || title.length > 160) {
        res.status(400);
        throw new Error('Provide a certificate title up to 160 characters');
      }
      record.title = title;
      changed = true;
    }
    if (Object.hasOwn(req.body, 'eventName')) {
      const eventName = typeof req.body.eventName === 'string' ? req.body.eventName.trim() : '';
      if (eventName.length > 160) {
        res.status(400);
        throw new Error('Event or hackathon name must be 160 characters or fewer');
      }
      record.eventName = eventName;
      changed = true;
    }
    if (Object.hasOwn(req.body, 'driveUrl')) {
      const driveUrl = parseCertificateUrl(req.body.driveUrl);
      if (!driveUrl) {
        res.status(400);
        throw new Error('Provide a valid http:// or https:// Google Drive or certificate link');
      }
      record.driveUrl = driveUrl;
      changed = true;
    }
    if (Object.hasOwn(req.body, 'notes')) {
      const notes = typeof req.body.notes === 'string' ? req.body.notes.trim() : '';
      if (notes.length > 1000) {
        res.status(400);
        throw new Error('Notes must be 1,000 characters or fewer');
      }
      record.notes = notes;
      changed = true;
    }
    if (Object.hasOwn(req.body, 'issuedAt')) {
      record.issuedAt = parseDate(req.body.issuedAt, 'Issue date', { optional: true });
      changed = true;
    }

    if (!changed) {
      res.status(400);
      throw new Error('Provide at least one certificate field to update');
    }

    await record.save();
    await recordActivity(req, {
      action: 'updated a certificate',
      entityType: 'certification',
      entityId: record._id,
      details: record.title,
    });

    const populated = await populateCertification(record._id, req.project._id);
    res.json({
      success: true,
      certification: formatCertification(populated),
    });
  } catch (error) {
    next(error);
  }
};

export const deleteCertification = async (req, res, next) => {
  try {
    const record = await Certification.findOne({
      _id: req.params.id,
      projectId: req.project._id,
    });
    if (!record) {
      res.status(404);
      throw new Error('Certificate not found in this project');
    }

    const access = buildAccessInfo(req);
    const isUploader = record.uploadedBy.equals(req.user._id);
    if (!req.isProjectLead && !(access.canEdit && isUploader)) {
      res.status(403);
      throw new Error('Only the project lead can remove teammates’ certificates (or editors removing their own)');
    }

    await recordActivity(req, {
      action: 'removed a certificate',
      entityType: 'certification',
      entityId: record._id,
      details: record.title,
    });
    await record.deleteOne();
    res.json({ success: true, message: 'Certificate removed' });
  } catch (error) {
    next(error);
  }
};

export const addCertificationComment = async (req, res, next) => {
  try {
    const access = buildAccessInfo(req);
    if (!access.canComment) {
      res.status(403);
      throw new Error('Comment access is required to post comments. Ask your project lead to update your permission.');
    }

    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
    if (!text || text.length > 1000) {
      res.status(400);
      throw new Error('Provide a comment between 1 and 1,000 characters');
    }

    const record = await Certification.findOne({
      _id: req.params.id,
      projectId: req.project._id,
    });
    if (!record) {
      res.status(404);
      throw new Error('Certificate not found in this project');
    }

    record.comments.push({
      author: req.user._id,
      authorName: req.user.name,
      text,
    });
    await record.save();

    const populated = await populateCertification(record._id, req.project._id);
    res.status(201).json({
      success: true,
      certification: formatCertification(populated),
    });
  } catch (error) {
    next(error);
  }
};

export const deleteCertificationComment = async (req, res, next) => {
  try {
    const record = await Certification.findOne({
      _id: req.params.id,
      projectId: req.project._id,
    });
    if (!record) {
      res.status(404);
      throw new Error('Certificate not found in this project');
    }

    const comment = record.comments.id(req.params.commentId);
    if (!comment) {
      res.status(404);
      throw new Error('Comment not found');
    }

    if (!req.isProjectLead && !comment.author.equals(req.user._id)) {
      res.status(403);
      throw new Error('You can only delete your own comments');
    }

    comment.deleteOne();
    await record.save();

    const populated = await populateCertification(record._id, req.project._id);
    res.json({
      success: true,
      certification: formatCertification(populated),
    });
  } catch (error) {
    next(error);
  }
};

export const updateCertificationAccess = async (req, res, next) => {
  try {
    let changed = false;

    if (Object.hasOwn(req.body, 'defaultAccess')) {
      if (!isValidCertificateAccess(req.body.defaultAccess)) {
        res.status(400);
        throw new Error(`defaultAccess must be one of: ${CERTIFICATE_ACCESS_LEVELS.join(', ')}`);
      }
      req.project.certificateDefaultAccess = req.body.defaultAccess;
      changed = true;
    }

    if (Object.hasOwn(req.body, 'memberAccess')) {
      const { userId, access } = req.body.memberAccess || {};
      if (!userId || (access !== '' && !isValidCertificateAccess(access))) {
        res.status(400);
        throw new Error('Provide a valid member userId and access level (default, view, comment, or edit)');
      }
      const member = req.project.members.find((entry) => entry.user.toString() === String(userId));
      if (!member) {
        res.status(404);
        throw new Error('Project member not found');
      }
      member.certificateAccess = access;
      changed = true;
    }

    if (Array.isArray(req.body.members)) {
      for (const item of req.body.members) {
        if (!item?.userId || (item.access !== '' && !isValidCertificateAccess(item.access))) {
          res.status(400);
          throw new Error('Each member permission must specify a valid userId and access level');
        }
        const member = req.project.members.find(
          (entry) => entry.user.toString() === String(item.userId)
        );
        if (member) {
          member.certificateAccess = item.access;
          changed = true;
        }
      }
    }

    if (!changed) {
      res.status(400);
      throw new Error('Provide defaultAccess or member permissions to update');
    }

    await req.project.save();
    const memberPermissions = await buildMemberPermissions(req.project);
    res.json({
      success: true,
      defaultAccess: req.project.certificateDefaultAccess,
      access: buildAccessInfo(req),
      memberPermissions,
    });
  } catch (error) {
    next(error);
  }
};
