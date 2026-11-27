import express from 'express';
import {
  getUsers,
  getPosts,
  assignPost,
  setUserStatus,
  deleteUser,
} from '../controllers/userController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// Every route below requires a logged-in admin
router.use(protect, adminOnly);

router.get('/', getUsers);
router.get('/posts', getPosts);
router.patch('/:id/post', assignPost);
router.patch('/:id/status', setUserStatus);
router.delete('/:id', deleteUser);

export default router;