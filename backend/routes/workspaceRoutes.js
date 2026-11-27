import express from 'express';
import { protect, adminOnly } from '../middleware/auth.js';
import {
  createAnnouncement,
  deleteAnnouncement,
  getActivity,
  getAnnouncements,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  updateAnnouncement,
} from '../controllers/communicationController.js';
import {
  createCalendarEvent,
  createMilestone,
  deleteCalendarEvent,
  deleteMilestone,
  getCalendarEvents,
  getMilestones,
  updateCalendarEvent,
  updateMilestone,
} from '../controllers/planningController.js';
import { createTask, deleteTask, getTasks, updateTask } from '../controllers/taskController.js';
import { getProjectTeam } from '../controllers/teamController.js';

const router = express.Router();

router.use(protect);

router.get('/team', getProjectTeam);
router.get('/tasks', getTasks);
router.post('/tasks', adminOnly, createTask);
router.patch('/tasks/:id', updateTask);
router.delete('/tasks/:id', adminOnly, deleteTask);

router.get('/milestones', getMilestones);
router.post('/milestones', adminOnly, createMilestone);
router.patch('/milestones/:id', adminOnly, updateMilestone);
router.delete('/milestones/:id', adminOnly, deleteMilestone);

router.get('/events', getCalendarEvents);
router.post('/events', adminOnly, createCalendarEvent);
router.patch('/events/:id', adminOnly, updateCalendarEvent);
router.delete('/events/:id', adminOnly, deleteCalendarEvent);

router.get('/activity', getActivity);
router.get('/announcements', getAnnouncements);
router.post('/announcements', adminOnly, createAnnouncement);
router.patch('/announcements/:id', adminOnly, updateAnnouncement);
router.delete('/announcements/:id', adminOnly, deleteAnnouncement);

router.get('/notifications', getNotifications);
router.patch('/notifications/read-all', markAllNotificationsRead);
router.patch('/notifications/:id/read', markNotificationRead);

export default router;
