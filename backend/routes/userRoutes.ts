import { Router } from 'express';
import { getProfile, updateProfile, changePassword, transferToOrganization, deleteAccount, getUsers, getOneUser, updateUser, deleteUser, getUserPaymentHistory } from '../controllers/userController';
import { authenticate } from '../middlewares/Auth';

const router = Router();

router.use(authenticate);

router.get('/', getUsers); 
router.get('/:id', getOneUser); 
router.get('/:userId/payment-history', getUserPaymentHistory);
router.put('/', updateUser);
router.delete('/:id', deleteUser);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.put('/change-password', changePassword);
router.post('/transfer-to-organization', transferToOrganization);
router.delete('/account', deleteAccount);

export default router;