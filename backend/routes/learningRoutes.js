import express from 'express';
import {
  completeLesson,
  createCourse,
  getCertificate,
  getCourses,
} from '../controllers/learningController.js';
import { protect } from '../middleware/auth.js';
import { projectLeadOnly, requireActiveProject } from '../middleware/projectAccess.js';

const router = express.Router();

router.use(protect, requireActiveProject);
router.get('/courses', getCourses);
router.post('/courses', projectLeadOnly, createCourse);
router.post('/courses/:courseId/lessons/:lessonId/complete', completeLesson);
router.get('/courses/:courseId/certificate', getCertificate);

export default router;
