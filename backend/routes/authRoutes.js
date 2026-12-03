import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  registerMember,
  loginMember,
  loginAdmin,
  loginWithGoogle,
  getMe,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Basic brute-force protection on auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts, please try again later' },
});

router.post('/register', authLimiter, registerMember);
router.post('/login', authLimiter, loginMember);
router.post('/admin/login', authLimiter, loginAdmin);
router.post('/google', authLimiter, loginWithGoogle);
router.get('/me', protect, getMe);

export default router;