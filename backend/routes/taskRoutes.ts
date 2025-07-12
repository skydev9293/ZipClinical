import { Router } from 'express';
import {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  getMyTasks,
  addComment,
  getTaskComments,
  getTaskStats,
  getTaskActivityLogs,
  getAdminAuditStats,
  getTopPerformers,
  getMostTaskCreators,
  getUsersWithNoCompletions,
  getCompletionLeaderboard,
  getAuditSummary
} from '../controllers/taskController';
import { authenticate } from '../middlewares/Auth';

const router = Router();

router.use(authenticate);

// Regular task routes
router.get('/', getTasks);
router.post('/', createTask);
router.get('/my-tasks', getMyTasks);
router.get('/stats', getTaskStats);
router.get('/:id', getTask);
router.put('/:id', updateTask);
router.delete('/:id', deleteTask);

// Task comments and activity routes
router.post('/:id/comments', addComment);     
router.get('/:id/comments', getTaskComments);
router.get('/:id/activity-logs', getTaskActivityLogs);

// Admin audit dashboard routes
router.get('/admin/audit/stats', getAdminAuditStats);
router.get('/admin/audit/top-performers', getTopPerformers);
router.get('/admin/audit/most-creators', getMostTaskCreators);
router.get('/admin/audit/no-completions', getUsersWithNoCompletions);
router.get('/admin/audit/leaderboard', getCompletionLeaderboard);
router.get('/admin/audit/summary', getAuditSummary);

export default router; 