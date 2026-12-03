import express from 'express';
import {
  addProjectMember,
  changeProjectLead,
  createProject,
  getProjectMembers,
  getProjects,
  removeProjectMember,
} from '../controllers/projectController.js';
import { protect } from '../middleware/auth.js';
import { workspaceOwnerOnly } from '../middleware/projectAccess.js';

const router = express.Router();

router.use(protect);
router.get('/', getProjects);
router.post('/', workspaceOwnerOnly, createProject);
router.patch('/:projectId/lead', workspaceOwnerOnly, changeProjectLead);
router.get('/:projectId/members', getProjectMembers);
router.post('/:projectId/members', addProjectMember);
router.delete('/:projectId/members/:userId', removeProjectMember);

export default router;
