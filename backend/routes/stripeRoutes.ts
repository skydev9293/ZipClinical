import { Router } from 'express';
import {
  createIndividualCheckout,
  createOrganizationCheckout,
  createSeatCheckout,
  getSubscriptionDetails,
  createCustomerPortal,
  cancelUserSubscription,
  reactivateUserSubscription,
  assignSeatToUser,
  unassignSeat,
  getOrganizationSeats,
  stripeWebhook,
  createMultipleSeatCheckout,
  manageSeats,
  cancelSeats
} from '../controllers/billingController';
import { authenticate } from '../middlewares/Auth';

const router = Router();

router.post('/stripe-webhook', stripeWebhook);

router.use(authenticate);

router.get('/subscription', getSubscriptionDetails);
router.post('/checkout/individual', createIndividualCheckout);
router.post('/checkout/organization', createOrganizationCheckout);
router.post('/checkout/seats', createSeatCheckout);
router.post('/customer-portal', createCustomerPortal);
router.post('/checkout/seats/multiple', createMultipleSeatCheckout);
router.post('/subscription/cancel', cancelUserSubscription);
router.post('/subscription/reactivate', reactivateUserSubscription);

router.get('/organization/seats', getOrganizationSeats);
router.post('/seats/assign', assignSeatToUser);
router.post('/seats/unassign', unassignSeat);
router.post('/seats/manage', manageSeats);
router.post('/seats/cancel', cancelSeats);

export default router;
