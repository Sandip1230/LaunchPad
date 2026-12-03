import express from 'express';
import { getProfilePhoto, uploadProfilePhoto } from '../controllers/profileController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/photos/:token', getProfilePhoto);
router.post(
  '/photo',
  protect,
  express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '2mb' }),
  uploadProfilePhoto
);

export default router;
