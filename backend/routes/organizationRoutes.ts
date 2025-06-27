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
  updateOrganizationProfile,
  getOrganizationProfile,
  sendOrganizationInvitation,
  acceptOrganizationInvitation
} from '../controllers/organizationController';
import { authenticate, authorize } from '../middlewares/Auth';

const router = Router();

router.post('/accept-invitation', acceptOrganizationInvitation);

router.use(authenticate);

router.get('/', getAllOrganizations);
router.get('/my/profile', getOrganizationProfile);
router.get('/:id', getOrganizationById);
router.post('/', authorize('admin'), createOrganization);
router.put('/', authorize('admin'), updateOrganization);
router.delete('/:id', authorize('admin'), deleteOrganization);
router.put('/toggle-status', authorize('admin'), toggleOrganizationStatus);
router.put('/assign-users', assignUsersToOrganization);
router.post('/send-invitation', authorize('owner'), sendOrganizationInvitation);

router.get('/my/members', getOrganizationMembers);
router.put('/my/members/role', authorize('owner'), updateOrganizationMemberRole);
router.delete('/my/members/:memberId', authorize('owner'), removeOrganizationMember);
router.get('/my/roles', getOrganizationRoles);
router.put('/my/profile', authorize('owner'), updateOrganizationProfile);

export default router; 