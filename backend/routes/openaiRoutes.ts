import { Router } from 'express';
import { 
  getPromptsTree, 
  getPromptById, 
  generateReport, 
  generateNonStreamingReport,
  extractImageCaption,
  getUserUsageStats,
  getAllUsageStats
} from '../controllers/openaiController';
import { authenticate, authorize } from '../middlewares/Auth';
import { 
  uploadFiles, 
  processFiles, 
  cleanupFiles, 
  handleMulterError 
} from '../middlewares/file';

const router = Router();

router.use(authenticate);

// Usage statistics routes
router.get('/usage/stats', getUserUsageStats);
router.get('/usage/all-stats', getAllUsageStats);
router.get('/usage/user/:id', getUserUsageStats);

// Prompt routes
router.get('/prompts/tree', getPromptsTree);
router.get('/prompts/:promptId', getPromptById);

// Report generation routes
router.post('/generate/stream', 
  uploadFiles,
  handleMulterError,
  processFiles,
  cleanupFiles,
  generateReport
);

router.post('/generate', 
  uploadFiles,
  handleMulterError,
  processFiles,
  cleanupFiles,
  generateNonStreamingReport
);

router.post('/extract-caption',
  uploadFiles,
  handleMulterError,
  processFiles,
  cleanupFiles,
  extractImageCaption
);

export default router;
