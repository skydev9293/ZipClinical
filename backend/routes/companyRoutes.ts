import { Router } from 'express';
import { 
  getCompany, 
  updateCompany, 
  getCompanyStats, 
  updatePlan, 
  deleteCompany, 
  getSettings,
  getCompanyMembers,
  updateMemberRole,
  updateMemberOrganization,
  removeMember,
  getCompanyRoles
} from '../controllers/companyController';
import { authenticate, requireOwner } from '../middlewares/Auth';

const router = Router();

router.use(authenticate);

router.get('/', getCompany);
router.put('/', requireOwner, updateCompany);
router.delete('/', requireOwner, deleteCompany);

router.get('/stats', getCompanyStats);
router.put('/plan', requireOwner, updatePlan);
router.get('/settings', requireOwner, getSettings);

// Member Management Routes (Owner only)
router.get('/members', requireOwner, getCompanyMembers);
router.put('/members/:memberId/role', requireOwner, updateMemberRole);
router.put('/members/:memberId/organization', requireOwner, updateMemberOrganization);
router.delete('/members/:memberId', requireOwner, removeMember);

// Role Management Routes (Owner only)
router.get('/roles', requireOwner, getCompanyRoles);

export default router;