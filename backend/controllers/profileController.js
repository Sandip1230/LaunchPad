import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { profilePhotoUrl, validateProfilePhoto } from '../utils/profilePhoto.js';

const photoBucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'profilePhotos' });

export const uploadProfilePhoto = async (req, res, next) => {
  let uploadedId;
  let committed = false;
  try {
    if (!Buffer.isBuffer(req.body) || !req.body.length) {
      res.status(400);
      throw new Error('Choose a JPEG, PNG, or WebP image to upload');
    }
    if (!validateProfilePhoto(req.body, req.get('content-type'))) {
      res.status(415);
      throw new Error('The image content does not match a supported JPEG, PNG, or WebP format');
    }

    const bucket = photoBucket();
    const token = randomBytes(24).toString('hex');
    const upload = bucket.openUploadStream(`profile-${req.user._id}`, {
      metadata: { contentType: req.get('content-type'), ownerId: req.user._id },
    });
    uploadedId = upload.id;
    await new Promise((resolve, reject) => {
      upload.once('finish', resolve);
      upload.once('error', reject);
      upload.end(req.body);
    });

    const previousFileId = await User.findById(req.user._id).select('+profilePhotoFileId');
    if (!previousFileId) {
      res.status(404);
      throw new Error('User account not found');
    }
    const oldFileId = previousFileId?.profilePhotoFileId;
    previousFileId.profilePhotoFileId = uploadedId;
    previousFileId.profilePhotoToken = token;
    await previousFileId.save();
    committed = true;
    if (oldFileId) {
      try {
        await bucket.delete(oldFileId);
      } catch (error) {
        console.error(`Could not remove previous profile photo ${oldFileId}: ${error.message}`);
      }
    }

    res.json({
      success: true,
      photo: profilePhotoUrl(previousFileId),
    });
  } catch (error) {
    if (uploadedId && !committed) {
      try {
        await photoBucket().delete(uploadedId);
      } catch (cleanupError) {
        console.error(`Could not clean up incomplete profile photo ${uploadedId}: ${cleanupError.message}`);
      }
    }
    next(error);
  }
};

export const getProfilePhoto = async (req, res, next) => {
  try {
    const user = await User.findOne({ profilePhotoToken: req.params.token })
      .select('+profilePhotoFileId +profilePhotoToken')
      .lean();
    if (!user?.profilePhotoFileId) {
      res.status(404);
      throw new Error('Profile photo not found');
    }

    const bucket = photoBucket();
    const [file] = await bucket.find({ _id: user.profilePhotoFileId }).toArray();
    if (!file) {
      res.status(404);
      throw new Error('Profile photo not found');
    }
    res.set({
      'Content-Type': file.metadata?.contentType || 'application/octet-stream',
      'Cache-Control': 'public, max-age=86400, immutable',
      'X-Content-Type-Options': 'nosniff',
    });
    bucket.openDownloadStream(user.profilePhotoFileId).on('error', next).pipe(res);
  } catch (error) {
    next(error);
  }
};

