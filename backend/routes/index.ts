import { Router } from 'express';
import authRoutes from './authRoutes';
import userRoutes from './userRoutes';
import openaiRoutes from './openaiRoutes';
import promptRoutes from './promptRoutes';
import organizationRoutes from './organizationRoutes';
import taskMetaRoutes from './taskMetaRoutes';
import taskRoutes from './taskRoutes';
import commentRoutes from './commentRoutes';
import fileRoutes from './fileRoutes';

const router = Router();

router.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0'
  });
});

router.get('/status', (req, res) => {
  res.json({
    status: 'OK',
    message: 'API is operational',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    version: process.env.npm_package_version || '1.0.0',
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    endpoints: {
      auth: '/api/v1/auth',
      users: '/api/v1/users',
      company: '/api/v1/company',
      openai: '/api/v1/openai',
      prompts: '/api/v1/prompts',
      organizations: '/api/v1/organizations',
      'task-meta': '/api/v1/task-meta',
      tasks: '/api/v1/tasks',
      comments: '/api/v1/comments',
      files: '/api/v1/files'
    }
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/openai', openaiRoutes);
router.use('/prompts', promptRoutes);
router.use('/organizations', organizationRoutes);
router.use('/task-meta', taskMetaRoutes);
router.use('/tasks', taskRoutes);
router.use('/comments', commentRoutes);
router.use('/files', fileRoutes);

export default router;