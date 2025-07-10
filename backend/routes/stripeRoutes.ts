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
  getExpiringSubscriptions,
  getOrganizationSeatDetails,
  syncSubscriptionWithStripeManually,
  getPaymentMethods,
  getBillingSubscriptions,
  setDefaultPaymentMethod,
  deletePaymentMethod,
  createSetupIntent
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
router.get('/organization/:organizationSubscriptionId/seats', getOrganizationSeatDetails);
router.post('/seats/assign', assignSeatToUser);
router.post('/seats/unassign', unassignSeat);

router.get('/subscriptions/expiring', getExpiringSubscriptions);
router.post('/subscription/sync', syncSubscriptionWithStripeManually);

// Billing management routes
router.get('/payment-methods', getPaymentMethods);
router.get('/subscriptions', getBillingSubscriptions);
router.post('/payment-methods/default', setDefaultPaymentMethod);
router.delete('/payment-methods/:paymentMethodId', deletePaymentMethod);
router.post('/setup-intent', createSetupIntent);

export default router;
