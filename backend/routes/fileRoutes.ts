import { Router } from 'express';
import {
  uploadFiles,
  serveFile,
  deleteFile,
  getFileInfo
} from '../controllers/fileController';
import { authenticate } from '../middlewares/Auth';
import {
  uploadTaskFiles,
  processTaskFiles,
  handleTaskFileError
} from '../middlewares/taskFiles';

const router = Router();

// Public route for serving files (with authentication check in the future if needed)
router.get('/:filename', serveFile);

// Protected routes
router.use(authenticate);

// Upload files
router.post('/upload',
  uploadTaskFiles,
  handleTaskFileError,
  processTaskFiles,
  uploadFiles
);

// Get file information
router.get('/info/:filename', getFileInfo);

// Delete file
router.delete('/:filename', deleteFile);

export default router; 