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
  getTaskActivityLogs
} from '../controllers/taskController';
import { authenticate } from '../middlewares/Auth';

const router = Router();

router.use(authenticate);

router.get('/', getTasks);
router.post('/', createTask);
router.get('/my-tasks', getMyTasks);
router.get('/stats', getTaskStats);
router.get('/:id', getTask);
router.put('/:id', updateTask);
router.delete('/:id', deleteTask);

router.post('/:id/comments', addComment);     
router.get('/:id/comments', getTaskComments);
router.get('/:id/activity-logs', getTaskActivityLogs);

export default router; 