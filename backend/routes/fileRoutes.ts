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

router.get('/:filename', serveFile);

router.use(authenticate);

router.post('/upload',
  (req, res, next) => {
    uploadTaskFiles(req, res, (err) => {
      if (err) {
        return handleTaskFileError(err, req, res, next);
      }
      next();
    });
  },
  processTaskFiles,
  uploadFiles
);

// Get file information
router.get('/info/:filename', getFileInfo);

// Delete file
router.delete('/:filename', deleteFile);

export default router; 