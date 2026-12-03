import express from 'express';
import {
  getUsers,
  getPosts,
  assignPost,
  assignAdditionalDesignations,
  setUserStatus,
  deleteUser,
} from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';
import { projectLeadOnly, requireActiveProject } from '../middleware/projectAccess.js';

const router = express.Router();

// Every route below requires a logged-in admin
router.use(protect, requireActiveProject, projectLeadOnly);

router.get('/', getUsers);
router.get('/posts', getPosts);
router.patch('/:id/post', assignPost);
router.patch('/:id/designations', assignAdditionalDesignations);
router.patch('/:id/status', setUserStatus);
router.delete('/:id', deleteUser);

export default router;