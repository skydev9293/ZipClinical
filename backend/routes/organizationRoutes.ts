import { Router } from 'express';
import {
  getAllOrganizations,
  getOrganizationById,
  createOrganization,
  updateOrganization,
  deleteOrganization,
  toggleOrganizationStatus,
  assignUsersToOrganization,
  getOrganizationMembers,
  updateOrganizationMemberRole,
  removeOrganizationMember,
  getOrganizationRoles,
  updateOrganizationProfile
} from '../controllers/organizationController';
import { authenticate, authorize } from '../middlewares/Auth';

const router = Router();

router.use(authenticate);

// Admin routes for organization management
router.get('/', getAllOrganizations);
router.get('/:id', getOrganizationById);
router.post('/', authorize('admin'), createOrganization);
router.put('/', authorize('admin'), updateOrganization);
router.delete('/:id', authorize('admin'), deleteOrganization);
router.put('/toggle-status', authorize('admin'), toggleOrganizationStatus);
router.put('/assign-users', assignUsersToOrganization);

// Organization owner routes for member management
router.get('/my/members', authorize('owner'), getOrganizationMembers);
router.put('/my/members/role', authorize('owner'), updateOrganizationMemberRole);
router.delete('/my/members/:memberId', authorize('owner'), removeOrganizationMember);
router.get('/my/roles', authorize('owner'), getOrganizationRoles);
router.put('/my/profile', authorize('owner'), updateOrganizationProfile);

export default router; 