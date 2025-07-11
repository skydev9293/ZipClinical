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
  createSetupIntent,
  getStripeProducts,
  createStripeProduct,
  updateStripeProduct,
  getStripeProductById,
  deleteStripeProduct,
  bulkUpdateStripeProducts,
  getStripePrices,
  createStripePrice,
  updateStripePrice,
  getStripePriceById,
  bulkUpdateStripePrices,
  getStripeCoupons,
  createStripeCoupon,
  updateStripeCoupon,
  deleteStripeCoupon,
  getStripeCouponById,
  getStripePromoCodes,
  createStripePromoCode,
  updateStripePromoCode,
  getStripePromoCodeById,
  bulkCreateStripePromoCodes,
  getStripeAnalytics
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

router.get('/payment-methods', getPaymentMethods);
router.get('/subscriptions', getBillingSubscriptions);
router.post('/payment-methods/default', setDefaultPaymentMethod);
router.delete('/payment-methods/:paymentMethodId', deletePaymentMethod);
router.post('/setup-intent', createSetupIntent);

// Admin routes for Stripe management
router.get('/admin/analytics', getStripeAnalytics);

// Product management
router.get('/admin/products', getStripeProducts);
router.post('/admin/products', createStripeProduct);
router.get('/admin/products/:productId', getStripeProductById);
router.put('/admin/products/:productId', updateStripeProduct);
router.delete('/admin/products/:productId', deleteStripeProduct);
router.put('/admin/products', bulkUpdateStripeProducts);

// Price management
router.get('/admin/prices', getStripePrices);
router.post('/admin/prices', createStripePrice);
router.get('/admin/prices/:priceId', getStripePriceById);
router.put('/admin/prices/:priceId', updateStripePrice);
router.put('/admin/prices', bulkUpdateStripePrices);

// Coupon management
router.get('/admin/coupons', getStripeCoupons);
router.post('/admin/coupons', createStripeCoupon);
router.get('/admin/coupons/:couponId', getStripeCouponById);
router.put('/admin/coupons/:couponId', updateStripeCoupon);
router.delete('/admin/coupons/:couponId', deleteStripeCoupon);

// Promo code management
router.get('/admin/promo-codes', getStripePromoCodes);
router.post('/admin/promo-codes', createStripePromoCode);
router.get('/admin/promo-codes/:promoCodeId', getStripePromoCodeById);
router.put('/admin/promo-codes', updateStripePromoCode);
router.post('/admin/promo-codes/bulk', bulkCreateStripePromoCodes);

export default router;
