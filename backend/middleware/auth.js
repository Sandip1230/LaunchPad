import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { isConfiguredAdminEmail } from '../utils/googleIdentity.js';

// Verifies the Bearer token and attaches the user to req.user
export const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization;

    if (!header || !header.startsWith('Bearer ')) {
      res.status(401);
      throw new Error('Not authorized, token missing');
    }

    const token = header.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      res.status(401);
      throw new Error('Not authorized, token invalid or expired');
    }

    const user = await User.findById(decoded.id).select(
      '+profilePhotoFileId +profilePhotoToken'
    );

    if (!user) {
      res.status(401);
      throw new Error('Not authorized, user no longer exists');
    }

    if (!user.isActive) {
      res.status(403);
      throw new Error('Your account has been deactivated');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

// Allows only admins (use after protect)
export const adminOnly = (req, res, next) => {
  if (
    req.user?.role === 'admin' &&
    isConfiguredAdminEmail(req.user.email, process.env.ADMIN_EMAIL)
  ) {
    return next();
  }
  res.status(403);
  next(new Error('Admin access required'));
};