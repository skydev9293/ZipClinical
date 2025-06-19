import { Router } from 'express';
import {
  getAllPrompts,
  getPromptsForUser,
  getPromptById,
  createPrompt,
  updatePrompt,
  deletePrompt,
  togglePromptStatus,
  getPromptCategories,
  getPromptStats,
  duplicatePrompt,
  assignPromptToOrganizations
} from '../controllers/promptController';
import { authenticate, authorize } from '../middlewares/Auth';

const router = Router();

router.use(authenticate);

router.get('/', getAllPrompts);
router.get('/user', getPromptsForUser);
router.get('/stats', getPromptStats);
router.get('/categories', getPromptCategories);
router.get('/:id', getPromptById);
router.post('/', createPrompt);
router.put('/', updatePrompt);
router.put('/toggle-status', togglePromptStatus);
router.put('/assign-organizations', assignPromptToOrganizations);
router.post('/:id/duplicate', duplicatePrompt);
router.delete('/:id', deletePrompt);

export default router;