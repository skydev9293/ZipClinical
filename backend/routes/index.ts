import { Router } from 'express';
import authRoutes from './authRoutes';
import userRoutes from './userRoutes';
import companyRoutes from './companyRoutes';
import openaiRoutes from './openaiRoutes';
import promptRoutes from './promptRoutes';
import organizationRoutes from './organizationRoutes';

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
      organizations: '/api/v1/organizations'
    }
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/company', companyRoutes);
router.use('/openai', openaiRoutes);
router.use('/prompts', promptRoutes);
router.use('/organizations', organizationRoutes);

export default router;