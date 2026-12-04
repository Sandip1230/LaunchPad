import express from 'express';
import { protect } from '../middleware/auth.js';
import {
  projectLeadOnly,
  projectLeadershipOnly,
  requireActiveProject,
} from '../middleware/projectAccess.js';
import {
  createAnnouncement,
  deleteAnnouncement,
  getActivity,
  getAnnouncements,
  getNotifications,
  getProjectLeads,
  markAllNotificationsRead,
  markNotificationRead,
  sendLeadMessage,
  sendTeamMessage,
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
router.use(requireActiveProject);

router.get('/team', getProjectTeam);
router.get('/tasks', getTasks);
router.post('/tasks', projectLeadOnly, createTask);
router.patch('/tasks/:id', updateTask);
router.delete('/tasks/:id', projectLeadOnly, deleteTask);

router.get('/milestones', getMilestones);
router.post('/milestones', projectLeadOnly, createMilestone);
router.patch('/milestones/:id', projectLeadOnly, updateMilestone);
router.delete('/milestones/:id', projectLeadOnly, deleteMilestone);

router.get('/events', getCalendarEvents);
router.post('/events', projectLeadOnly, createCalendarEvent);
router.patch('/events/:id', projectLeadOnly, updateCalendarEvent);
router.delete('/events/:id', projectLeadOnly, deleteCalendarEvent);

router.get('/activity', getActivity);
router.get('/announcements', getAnnouncements);
router.post('/announcements', projectLeadOnly, createAnnouncement);
router.patch('/announcements/:id', projectLeadOnly, updateAnnouncement);
router.delete('/announcements/:id', projectLeadOnly, deleteAnnouncement);

router.get('/notifications', getNotifications);
router.post('/messages', projectLeadershipOnly, sendTeamMessage);
router.get('/leads', getProjectLeads);
router.post('/lead-messages', sendLeadMessage);
router.patch('/notifications/read-all', markAllNotificationsRead);
router.patch('/notifications/:id/read', markNotificationRead);

export default router;
