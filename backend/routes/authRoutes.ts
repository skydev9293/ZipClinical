// routes/authRoutes.ts
import { Router } from 'express';
import { 
    signout, 
    verifyEmail, 
    resendVerification, 
    forgotPassword, 
    resetPassword, 
    refreshToken, 
    signup, 
    signin, 
    getCurrentUser 
} from '../controllers/authController';
import { getTeamMembers,inviteTeamMember,updateMemberRole,removeMember } from '../controllers/teamController';
import {
    authenticate,
    requireOwner,
} from '../middlewares/Auth';


const router = Router();

router.post('/signup', signup);
router.post('/signin', signin);
router.post('/verify-email', verifyEmail);
router.post('/resend-verification', resendVerification);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.post('/refresh-token', refreshToken);

router.use(authenticate);
router.get('/me', getCurrentUser);
router.post('/signout', signout);

router.get('/team/members', getTeamMembers);
router.post('/team/invite', requireOwner, inviteTeamMember);
router.put('/team/members/:memberId/role', requireOwner, updateMemberRole);
router.delete('/team/members/:memberId', requireOwner, removeMember);

export default router;