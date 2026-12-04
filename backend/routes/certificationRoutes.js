import express from 'express';
import {
  addCertificationComment,
  createCertification,
  deleteCertification,
  deleteCertificationComment,
  getCertifications,
  updateCertification,
  updateCertificationAccess,
} from '../controllers/certificationController.js';
import { protect } from '../middleware/auth.js';
import { projectLeadOnly, requireActiveProject } from '../middleware/projectAccess.js';

const router = express.Router();

router.use(protect, requireActiveProject);
router.get('/', getCertifications);
router.post('/', createCertification);
router.patch('/access', projectLeadOnly, updateCertificationAccess);
router.patch('/:id', updateCertification);
router.delete('/:id', deleteCertification);
router.post('/:id/comments', addCertificationComment);
router.delete('/:id/comments/:commentId', deleteCertificationComment);

export default router;
