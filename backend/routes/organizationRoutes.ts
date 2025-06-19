import { Router } from 'express';
import {
  getAllOrganizations,
  getOrganizationById,
  createOrganization,
  updateOrganization,
  deleteOrganization,
  toggleOrganizationStatus,
  getOrganizationStats,
  assignUsersToOrganization
} from '../controllers/organizationController';
import { authenticate, authorize } from '../middlewares/Auth';

const router = Router();

router.use(authenticate);

router.get('/', getAllOrganizations);

router.get('/stats', getOrganizationStats);

router.get('/:id', getOrganizationById);

router.post('/', createOrganization);

router.put('/', updateOrganization);

router.put('/toggle-status', toggleOrganizationStatus);

router.put('/assign-users', assignUsersToOrganization);

router.delete('/:id', deleteOrganization);

export default router; 