import express from 'express';
import {
  getTaskStatuses,
  createTaskStatus,
  updateTaskStatus,
  deleteTaskStatus,
  toggleTaskStatusStatus,
  
  getTaskTypes,
  createTaskType,
  updateTaskType,
  deleteTaskType,
  toggleTaskTypeStatus,
  
  getTaskTags,
  createTaskTag,
  updateTaskTag,
  deleteTaskTag,
  toggleTaskTagStatus
} from '../controllers/taskmetaController';
import { authenticate } from '../middlewares/Auth';

const router = express.Router();

router.use(authenticate);

router.get('/statuses', getTaskStatuses);
router.post('/statuses', createTaskStatus);
router.put('/statuses', updateTaskStatus);
router.delete('/statuses/:id', deleteTaskStatus);
router.put('/statuses/toggle-status', toggleTaskStatusStatus);

router.get('/types', getTaskTypes);
router.post('/types', createTaskType);
router.put('/types', updateTaskType);
router.delete('/types/:id', deleteTaskType);
router.put('/types/toggle-status', toggleTaskTypeStatus);

router.get('/templates', getTaskTags);
router.post('/templates', createTaskTag);
router.put('/templates', updateTaskTag);
router.delete('/templates/:id', deleteTaskTag);
router.put('/templates/toggle-status', toggleTaskTagStatus);

export default router; 