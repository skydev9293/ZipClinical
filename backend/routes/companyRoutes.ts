import { Router } from 'express';
import { getCompany, updateCompany, deleteCompany, getCompanyStats, getMembers, updatePlan, getSettings } from '../controllers/companyController';
import { authenticate, requireOwner } from '../middlewares/Auth';

const router = Router();

router.use(authenticate);

router.get('/', getCompany);
router.put('/', requireOwner, updateCompany);
router.delete('/', requireOwner, deleteCompany);
router.get('/stats', getCompanyStats);
router.get('/members', getMembers);
router.put('/plan', requireOwner, updatePlan);
router.get('/settings', requireOwner, getSettings);

export default router;