import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { responseHandler } from '../utils/response';
import { catchAsync } from '../middlewares/errorHandler';
import { MESSAGES } from '../constants';
import stripe, {
  createIndividualCheckoutSession,
  createOrganizationOwnerCheckoutSession,
  createSeatCheckoutSession,
  createMultipleSeatCheckoutSession,
  createCustomerPortalSession,
  cancelSubscription,
  reactivateSubscription,
  hasActiveSubscription,
  getUserSubscriptionDetails,
  processSuccessfulCheckout,
  logWebhookEvent,
  markWebhookEventProcessed,
  processMultipleSeatCheckout,
  getOrganizationSeatCounts,
  getSubscriptionFromStripe,
  syncSubscriptionWithStripe
} from '../utils/stripe';

const prisma = new PrismaClient();

interface CreateIndividualCheckoutRequest {
  successUrl: string;
  cancelUrl: string;
}

interface CreateOrganizationCheckoutRequest {
  organizationName: string;
  successUrl: string;
  cancelUrl: string;
}

interface CreateSeatCheckoutRequest {
  organizationSubscriptionId: string;
  seatType: 'ADVANCED' | 'LIMITED';
  quantity: number;
  successUrl: string;
  cancelUrl: string;
}

interface CreateMultipleSeatCheckoutRequest {
  organizationSubscriptionId: string;
  seats: Array<{ type: 'ADVANCED' | 'LIMITED'; quantity: number }>;
  successUrl: string;
  cancelUrl: string;
  promoCode?: string;
}

interface CustomerPortalRequest {
  returnUrl: string;
}

interface CancelSubscriptionRequest {
  subscriptionId: string;
  cancelAtPeriodEnd?: boolean;
}

interface AssignSeatRequest {
  seatSubscriptionId: string;
  userId: string;
}

const handleSubscriptionExpiration = async (stripeSubscriptionId: string) => {
  try {
    const individualSub = await prisma.individualSubscription.findUnique({
      where: { stripeSubscriptionId },
      include: { user: true }
    });

    if (individualSub) {
      await prisma.$transaction(async (tx) => {
        await tx.individualSubscription.update({
          where: { stripeSubscriptionId },
          data: { 
            status: 'CANCELED',
            canceledAt: new Date()
          }
        });

        await tx.user.update({
          where: { id: individualSub.userId },
          data: { 
            subscriptionType: 'FREE',
            seatType: null,
            organizationId: null
          }
        });
      });

      console.log(`Individual subscription expired for user ${individualSub.user.email}`);
      return;
    }

    const orgSub = await prisma.organizationSubscription.findUnique({
      where: { stripeSubscriptionId },
      include: { 
        owner: true,
        seatSubscriptions: {
          include: { user: true }
        }
      }
    });

    if (orgSub) {
      await prisma.$transaction(async (tx) => {
        await tx.organizationSubscription.update({
          where: { stripeSubscriptionId },
          data: { 
            status: 'CANCELED',
            canceledAt: new Date()
          }
        });

        await tx.user.update({
          where: { id: orgSub.ownerId },
          data: { 
            subscriptionType: 'FREE',
            seatType: null,
            organizationId: null
          }
        });

        for (const seat of orgSub.seatSubscriptions) {
          if (seat.user) {
            await tx.user.update({
              where: { id: seat.user.id },
              data: { 
                subscriptionType: 'FREE',
                seatType: null,
                organizationId: null
              }
            });
          }
        }
      });

      console.log(`Organization subscription expired for owner ${orgSub.owner.email}`);
      return;
    }

    const seatSub = await prisma.seatSubscription.findUnique({
      where: { stripeSubscriptionId },
      include: { 
        user: true,
        organizationSubscription: {
          include: { owner: true }
        }
      }
    });

    if (seatSub) {
      await prisma.$transaction(async (tx) => {
        await tx.seatSubscription.update({
          where: { stripeSubscriptionId },
          data: { 
            status: 'CANCELED',
            canceledAt: new Date()
          }
        });

        if (seatSub.user) {
          await tx.user.update({
            where: { id: seatSub.user.id },
            data: { 
              subscriptionType: 'FREE',
              seatType: null,
              organizationId: null
            }
          });
        }
      });

      console.log(`Seat subscription expired for user ${seatSub.user?.email || 'unassigned'}`);
      return;
    }

    console.log(`No subscription found for Stripe ID: ${stripeSubscriptionId}`);
  } catch (error) {
    console.error('Error handling subscription expiration:', error);
    throw error;
  }
};

const handleSubscriptionUpdate = async (subscription: any) => {
  try {
    const stripeSubscriptionId = subscription.id;
    const status = subscription.status.toUpperCase();
    const currentPeriodStart = new Date(subscription.current_period_start * 1000);
    const currentPeriodEnd = new Date(subscription.current_period_end * 1000);
    const cancelAtPeriodEnd = subscription.cancel_at_period_end;

    const individualSub = await prisma.individualSubscription.findUnique({
      where: { stripeSubscriptionId }
    });

    if (individualSub) {
      await prisma.individualSubscription.update({
        where: { stripeSubscriptionId },
        data: {
          status: status as any,
          currentPeriodStart,
          currentPeriodEnd,
          cancelAtPeriodEnd
        }
      });
      return;
    }

    const orgSub = await prisma.organizationSubscription.findUnique({
      where: { stripeSubscriptionId }
    });

    if (orgSub) {
      await prisma.organizationSubscription.update({
        where: { stripeSubscriptionId },
        data: {
          status: status as any,
          currentPeriodStart,
          currentPeriodEnd,
          cancelAtPeriodEnd
        }
      });
      return;
    }

    const seatSub = await prisma.seatSubscription.findUnique({
      where: { stripeSubscriptionId }
    });

    if (seatSub) {
      await prisma.seatSubscription.update({
        where: { stripeSubscriptionId },
        data: {
          status: status as any,
          currentPeriodStart,
          currentPeriodEnd,
          cancelAtPeriodEnd
        }
      });
      return;
    }

    console.log(`No subscription found for update: ${stripeSubscriptionId}`);
  } catch (error) {
    console.error('Error handling subscription update:', error);
    throw error;
  }
};

const createIndividualCheckout = catchAsync(async (req: Request<{}, {}, CreateIndividualCheckoutRequest>, res: Response): Promise<void> => {
  const { successUrl, cancelUrl } = req.body;
  const userId = req.user!.userId;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { individualSubscription: true }
  });

  if (!user) {
    return responseHandler.notFound(res, MESSAGES.ERROR.USER_NOT_FOUND);
  }

  if (user.individualSubscription?.status === 'ACTIVE') {
    return responseHandler.badRequest(res, 'User already has an active individual subscription');
  }

  if (user.subscriptionType !== 'FREE') {
    return responseHandler.badRequest(res, 'User already has an active subscription');
  }

  const session = await createIndividualCheckoutSession(
    userId,
    user.email,
    successUrl,
    cancelUrl,
    `${user.firstName} ${user.lastName}`
  );

  responseHandler.success(res, 'Checkout session created successfully', { 
    sessionId: session.id,
    url: session.url 
  });
});

const createOrganizationCheckout = catchAsync(async (req: Request<{}, {}, CreateOrganizationCheckoutRequest>, res: Response): Promise<void> => {
  const { organizationName, successUrl, cancelUrl } = req.body;
  const userId = req.user!.userId;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { organizationOwnership: true }
  });

  if (!user) {
    return responseHandler.notFound(res, MESSAGES.ERROR.USER_NOT_FOUND);
  }

  if (user.organizationOwnership.some(sub => sub.status === 'ACTIVE')) {
    return responseHandler.badRequest(res, 'User already owns an active organization subscription');
  }

  if (user.subscriptionType !== 'FREE') {
    return responseHandler.badRequest(res, 'User already has an active subscription');
  }

  const session = await createOrganizationOwnerCheckoutSession(
    userId,
    user.email,
    organizationName,
    successUrl,
    cancelUrl,
    `${user.firstName} ${user.lastName}`
  );

  responseHandler.success(res, 'Organization checkout session created successfully', { 
    sessionId: session.id,
    url: session.url 
  });
});

const createSeatCheckout = catchAsync(async (req: Request<{}, {}, CreateSeatCheckoutRequest>, res: Response): Promise<void> => {
  const { organizationSubscriptionId, seatType, quantity, successUrl, cancelUrl } = req.body;
  console.log('body', req.body);
  const userId = req.user!.userId;

  const orgSubscription = await prisma.organizationSubscription.findUnique({
    where: { id: organizationSubscriptionId },
    include: { owner: true }
  });

  if (!orgSubscription) {
    return responseHandler.notFound(res, 'Organization subscription not found');
  }

  if (orgSubscription.ownerId !== userId) {
    return responseHandler.forbidden(res, 'Only organization owner can purchase seats');
  }

  if (orgSubscription.status !== 'ACTIVE') {
    return responseHandler.badRequest(res, 'Organization subscription is not active');
  }

  const session = await createSeatCheckoutSession(
    organizationSubscriptionId,
    seatType,
    quantity,
    successUrl,
    cancelUrl
  );

  responseHandler.success(res, 'Seat checkout session created successfully', { 
    sessionId: session.id,
    url: session.url 
  });
});

const createMultipleSeatCheckout = catchAsync(async (req: Request<{}, {}, CreateMultipleSeatCheckoutRequest>, res: Response): Promise<void> => {
  const { organizationSubscriptionId, seats, successUrl, cancelUrl, promoCode } = req.body;
  const userId = req.user!.userId;

  console.log('payload ----------->', req.body);

  const orgSubscription = await prisma.organizationSubscription.findUnique({
    where: { id: organizationSubscriptionId },
    include: { 
      owner: true,
      seatSubscriptions: {
        where: { status: 'ACTIVE' }
      }
    }
  });

  if (!orgSubscription) {
    return responseHandler.notFound(res, 'Organization subscription not found');
  }

  if (orgSubscription.ownerId !== userId) {
    return responseHandler.forbidden(res, 'Only organization owner can purchase seats');
  }

  if (orgSubscription.status !== 'ACTIVE') {
    return responseHandler.badRequest(res, 'Organization subscription is not active');
  }

  const existingSeats = orgSubscription.seatSubscriptions;
  const seatsToUpdate: Array<{ seatType: 'ADVANCED' | 'LIMITED'; newQuantity: number; existingSubscription: any }> = [];
  const seatsToCreate: Array<{ type: 'ADVANCED' | 'LIMITED'; quantity: number }> = [];

  for (const seat of seats) {
    const existingSeat = existingSeats.find(s => s.seatType === seat.type);
    
    if (existingSeat) {
      seatsToUpdate.push({
        seatType: seat.type,
        newQuantity: existingSeat.quantity + seat.quantity,
        existingSubscription: existingSeat
      });
    } else {
      if(seat.quantity > 0) {
        seatsToCreate.push(seat);
      }
    }
  }

  try {
    for (const seatUpdate of seatsToUpdate) {
      await stripe.subscriptions.update(seatUpdate.existingSubscription.stripeSubscriptionId, {
        items: [{
          id: seatUpdate.existingSubscription.metadata?.subscriptionItemId,
          quantity: seatUpdate.newQuantity
        }]
      });

      await prisma.seatSubscription.update({
        where: { id: seatUpdate.existingSubscription.id },
        data: {
          quantity: seatUpdate.newQuantity,
          metadata: {
            ...seatUpdate.existingSubscription.metadata,
            updatedAt: new Date().toISOString(),
            lastUpdateReason: 'quantity_increase'
          }
        }
      });

      console.log(`Updated existing ${seatUpdate.seatType} seat subscription to quantity: ${seatUpdate.newQuantity}`);
    }

    if (seatsToCreate.length > 0) {
      const session = await createMultipleSeatCheckoutSession(
        organizationSubscriptionId,
        seatsToCreate,
        successUrl,
        cancelUrl,
        promoCode
      );

      responseHandler.success(res, 'Seat subscriptions updated and new checkout session created', { 
        updated: seatsToUpdate.map(s => ({ 
          seatType: s.seatType, 
          newQuantity: s.newQuantity 
        })),
        sessionId: session.id,
        url: session.url 
      });
    } else {
      responseHandler.success(res, 'All seat subscriptions updated successfully', { 
        updated: seatsToUpdate.map(s => ({ 
          seatType: s.seatType, 
          newQuantity: s.newQuantity 
        }))
      });
    }

  } catch (error) {
    console.error('Error updating seat subscriptions:', error);
    responseHandler.internalError(res, 'Failed to update seat subscriptions');
  }
});

const getSubscriptionDetails = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;

  const subscriptionDetails = await getUserSubscriptionDetails(userId);

  if (!subscriptionDetails) {
    return responseHandler.notFound(res, MESSAGES.ERROR.USER_NOT_FOUND);
  }

  const hasActive = await hasActiveSubscription(userId);

  responseHandler.success(res, 'Subscription details retrieved successfully', {
    user: subscriptionDetails,
    hasActiveSubscription: hasActive
  });
});

const createCustomerPortal = catchAsync(async (req: Request<{}, {}, CustomerPortalRequest>, res: Response): Promise<void> => {
  const { returnUrl } = req.body;
  const userId = req.user!.userId;

  const user = await prisma.user.findUnique({
    where: { id: userId }
  });

  if (!user || !user.stripeCustomerId) {
    return responseHandler.badRequest(res, 'No Stripe customer found for this user');
  }

  const session = await createCustomerPortalSession(user.stripeCustomerId, returnUrl);

  responseHandler.success(res, 'Customer portal session created successfully', { 
    url: session.url 
  });
});

const cancelUserSubscription = catchAsync(async (req: Request<{}, {}, CancelSubscriptionRequest>, res: Response): Promise<void> => {
  const { subscriptionId, cancelAtPeriodEnd = true } = req.body;
  const userId = req.user!.userId;

  const individualSub = await prisma.individualSubscription.findUnique({
    where: { stripeSubscriptionId: subscriptionId },
    include: { user: true }
  });

  const orgSub = await prisma.organizationSubscription.findUnique({
    where: { stripeSubscriptionId: subscriptionId },
    include: { owner: true }
  });

  const seatSub = await prisma.seatSubscription.findUnique({
    where: { stripeSubscriptionId: subscriptionId },
    include: { 
      organizationSubscription: {
        include: { owner: true }
      }
    }
  });

  if (!individualSub && !orgSub && !seatSub) {
    return responseHandler.notFound(res, 'Subscription not found');
  }

  if (individualSub && individualSub.userId !== userId) {
    return responseHandler.forbidden(res, 'Not authorized to cancel this subscription');
  }

  if (orgSub && orgSub.ownerId !== userId) {
    return responseHandler.forbidden(res, 'Not authorized to cancel this subscription');
  }

  if (seatSub && seatSub.organizationSubscription.ownerId !== userId) {
    return responseHandler.forbidden(res, 'Not authorized to cancel this subscription');
  }

  await cancelSubscription(subscriptionId, cancelAtPeriodEnd);

  responseHandler.success(res, 'Subscription cancelled successfully');
});

const reactivateUserSubscription = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { subscriptionId } = req.body;
  const userId = req.user!.userId;

  const individualSub = await prisma.individualSubscription.findUnique({
    where: { stripeSubscriptionId: subscriptionId },
    include: { user: true }
  });

  const orgSub = await prisma.organizationSubscription.findUnique({
    where: { stripeSubscriptionId: subscriptionId },
    include: { owner: true }
  });

  const seatSub = await prisma.seatSubscription.findUnique({
    where: { stripeSubscriptionId: subscriptionId },
    include: { 
      organizationSubscription: {
        include: { owner: true }
      }
    }
  });

  if (!individualSub && !orgSub && !seatSub) {
    return responseHandler.notFound(res, 'Subscription not found');
  }

  if (individualSub && individualSub.userId !== userId) {
    return responseHandler.forbidden(res, 'Not authorized to reactivate this subscription');
  }

  if (orgSub && orgSub.ownerId !== userId) {
    return responseHandler.forbidden(res, 'Not authorized to reactivate this subscription');
  }

  if (seatSub && seatSub.organizationSubscription.ownerId !== userId) {
    return responseHandler.forbidden(res, 'Not authorized to reactivate this subscription');
  }

  await reactivateSubscription(subscriptionId);

  responseHandler.success(res, 'Subscription reactivated successfully');
});

const assignSeatToUser = catchAsync(async (req: Request<{}, {}, AssignSeatRequest>, res: Response): Promise<void> => {
  const { seatSubscriptionId, userId: targetUserId } = req.body;
  const userId = req.user!.userId;

  const seatSubscription = await prisma.seatSubscription.findUnique({
    where: { id: seatSubscriptionId },
    include: {
      organizationSubscription: {
        include: { owner: true, organization: true }
      },
      user: true
    }
  });

  if (!seatSubscription) {
    return responseHandler.notFound(res, 'Seat subscription not found');
  }

  if (seatSubscription.organizationSubscription.ownerId !== userId) {
    return responseHandler.forbidden(res, 'Only organization owner can assign seats');
  }

  if (seatSubscription.userId) {
    return responseHandler.badRequest(res, 'Seat is already assigned to a user');
  }

  if (seatSubscription.status !== 'ACTIVE') {
    return responseHandler.badRequest(res, 'Seat subscription is not active');
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId }
  });

  if (!targetUser) {
    return responseHandler.notFound(res, 'Target user not found');
  }

  if (targetUser.subscriptionType !== 'FREE') {
    return responseHandler.badRequest(res, 'Target user already has an active subscription');
  }

  const updatedSeat = await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: targetUserId },
      data: {
        subscriptionType: 'ORGANIZATION_MEMBER',
        seatType: seatSubscription.seatType,
        organizationId: seatSubscription.organizationSubscription.organizationId
      }
    });

    return await tx.seatSubscription.update({
      where: { id: seatSubscriptionId },
      data: { userId: targetUserId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });
  });

  responseHandler.success(res, 'Seat assigned successfully', { seat: updatedSeat });
});

const unassignSeat = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { seatSubscriptionId } = req.body;
  const userId = req.user!.userId;

  const seatSubscription = await prisma.seatSubscription.findUnique({
    where: { id: seatSubscriptionId },
    include: {
      organizationSubscription: {
        include: { owner: true }
      },
      user: true
    }
  });

  if (!seatSubscription) {
    return responseHandler.notFound(res, 'Seat subscription not found');
  }

  if (seatSubscription.organizationSubscription.ownerId !== userId) {
    return responseHandler.forbidden(res, 'Only organization owner can unassign seats');
  }

  if (!seatSubscription.userId) {
    return responseHandler.badRequest(res, 'Seat is not assigned to any user');
  }

  const updatedSeat = await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: seatSubscription.userId! },
      data: {
        subscriptionType: 'FREE',
        seatType: null,
        organizationId: null
      }
    });

    return await tx.seatSubscription.update({
      where: { id: seatSubscriptionId },
      data: { userId: null }
    });
  });

  responseHandler.success(res, 'Seat unassigned successfully', { seat: updatedSeat });
});

const getOrganizationSeats = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;

  const organizationSubscriptions = await prisma.organizationSubscription.findMany({
    where: { ownerId: userId },
    include: {
      organization: true,
      seatSubscriptions: {
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              isActive: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }
    }
  });

  responseHandler.success(res, 'Organization seats retrieved successfully', { 
    organizations: organizationSubscriptions 
  });
});

const stripeWebhook = catchAsync(async (req: Request, res: Response): Promise<void> => {
  try {
    const event = req.body;
    await logWebhookEvent(event);

    switch (event.type) {
      case 'checkout.session.completed':
        const session = event.data.object;
        
        if (session.metadata?.type === 'multiple_seats') {
          await processMultipleSeatCheckout(session);
        } else {
          await processSuccessfulCheckout(session);
        }
        break;

      case 'customer.subscription.updated':
        const updatedSubscription = event.data.object;
        await handleSubscriptionUpdate(updatedSubscription);
        break;

      case 'customer.subscription.deleted':
        const deletedSubscription = event.data.object;
        await handleSubscriptionExpiration(deletedSubscription.id);
        break;

      case 'invoice.payment_succeeded':
        const succeededInvoice = event.data.object;
        console.log(`Payment succeeded for subscription: ${succeededInvoice.subscription}`);
        console.log('succeededInvoice -------------->', succeededInvoice);
        
        if (succeededInvoice.billing_reason === 'subscription_cycle') {
          await handleSuccessfulPayment(succeededInvoice);
        }
        
        if (succeededInvoice.billing_reason === 'subscription_update') {
          await handleSubscriptionQuantityUpdate(succeededInvoice);
        }
        break;

      case 'invoice.payment_failed':
        const failedInvoice = event.data.object;
        console.log(`Payment failed for subscription: ${failedInvoice.subscription}`);
        
        await handleFailedPayment(failedInvoice);
        break;

      case 'customer.subscription.trial_will_end':
        const trialEndingSubscription = event.data.object;
        console.log(`Trial ending soon for subscription: ${trialEndingSubscription.id}`);
        await handleTrialEnding(trialEndingSubscription);
        break;

      case 'invoice.upcoming':
        const upcomingInvoice = event.data.object;
        console.log(`Upcoming invoice for subscription: ${upcomingInvoice.subscription}`);
        await handleUpcomingInvoice(upcomingInvoice);
        break;
      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    await markWebhookEventProcessed(event.id);
    
    responseHandler.success(res, 'Webhook processed successfully');
  } catch (error) {
    console.error('Webhook processing error:', error);
    await markWebhookEventProcessed(req.body.id, (error as Error).message);
    return responseHandler.error(res, 'Webhook processing failed');
  }
});

const handleSuccessfulPayment = async (invoice: any) => {
  try {
    console.log(`Payment successful for customer: ${invoice.customer}`);
  } catch (error) {
    console.error('Error handling successful payment:', error);
  }
};

const handleFailedPayment = async (invoice: any) => {
  try {
    console.log(`Payment failed for customer: ${invoice.customer}`);
  } catch (error) {
    console.error('Error handling failed payment:', error);
  }
};

const handleTrialEnding = async (subscription: any) => {
  try {
    console.log(`Trial ending for subscription: ${subscription.id}`);
  } catch (error) {
    console.error('Error handling trial ending:', error);
  }
};

const handleUpcomingInvoice = async (invoice: any) => {
  try {
    console.log(`Upcoming invoice for customer: ${invoice.customer}`);
  } catch (error) {
    console.error('Error handling upcoming invoice:', error);
  }
};

const handleSubscriptionQuantityUpdate = async (invoice: any) => {
  try {

    console.log('invoice -----------> ', invoice);
    const { subscription} = invoice.parent.subscription_details;
    if (!invoice) {
      console.error('No subscription ID found in invoice');
      return;
    }

    const stripeSubscription = await stripe.subscriptions.retrieve(subscription, {
      expand: ['items.data.price']
    });

    const user = await prisma.user.findFirst({
      where: { stripeCustomerId: invoice.customer },
      include: {
        organizationOwnership: {
          where: { status: 'ACTIVE' },
          include: {
            seatSubscriptions: {
              where: { status: 'ACTIVE' }
            }
          }
        }
      }
    });

    console.log('user -------------->', user);
    console.log('stripeSubscription -------------->', stripeSubscription);

    if (!user || !user.organizationOwnership.length) {
      console.error('No active organization subscription found for customer:', invoice.customer);
      return;
    }

    const orgSubscription = user.organizationOwnership[0];

    for (const item of stripeSubscription.items.data) {
      const priceId = item.price.id;
      const newQuantity = item.quantity || 0;

      let seatType: 'ADVANCED' | 'LIMITED';
      if (priceId === process.env.STRIPE_ADVANCED_SEAT_PRICE_ID) {
        seatType = 'ADVANCED';
      } else if (priceId === process.env.STRIPE_LIMITED_SEAT_PRICE_ID) {
        seatType = 'LIMITED';
      } else {
        console.warn(`Unknown price ID: ${priceId}, skipping`);
        continue;
      }

      const currentSeats = orgSubscription.seatSubscriptions.filter(seat => 
        seat.seatType === seatType && 
        seat.stripeSubscriptionId.startsWith(invoice.subscription)
      );

      const currentQuantity = currentSeats.length;

      console.log(`Updating ${seatType} seats: ${currentQuantity} -> ${newQuantity}`);

      if (newQuantity > currentQuantity) {
        const seatsToAdd = newQuantity - currentQuantity;
        for (let i = 0; i < seatsToAdd; i++) {
          await prisma.seatSubscription.create({
            data: {
              organizationSubscriptionId: orgSubscription.id,
              seatType,
              stripeCustomerId: invoice.customer,
              stripeSubscriptionId: `${invoice.subscription}_${item.id}_${currentQuantity + i}`,
              stripePriceId: priceId,
              stripeProductId: item.price.product as string,
              status: stripeSubscription.status.toUpperCase() as any,
              currentPeriodStart: new Date(item.current_period_start * 1000),
              currentPeriodEnd: new Date(item.current_period_end * 1000),
              cancelAtPeriodEnd: stripeSubscription.cancel_at_period_end,
              trialStart: stripeSubscription.trial_start ? new Date(stripeSubscription.trial_start * 1000) : null,
              trialEnd: stripeSubscription.trial_end ? new Date(stripeSubscription.trial_end * 1000) : null,
              metadata: {
                subscriptionItemId: item.id,
                seatIndex: currentQuantity + i,
                originalStripeSubscriptionId: invoice.subscription,
                addedViaUpdate: true,
                updateInvoiceId: invoice.id
              },
            },
          });
        }
      } else if (newQuantity < currentQuantity) {
        // Remove excess seats (cancel the ones without assigned users first)
        const seatsToRemove = currentQuantity - newQuantity;
        
        // Sort seats to remove unassigned ones first
        const sortedSeats = currentSeats.sort((a, b) => {
          if (!a.userId && b.userId) return -1;
          if (a.userId && !b.userId) return 1;
          return 0;
        });

        const seatsToCancel = sortedSeats.slice(0, seatsToRemove);
        
        for (const seat of seatsToCancel) {
          await prisma.$transaction(async (tx) => {
            // If seat is assigned to a user, unassign them first
            if (seat.userId) {
              await tx.user.update({
                where: { id: seat.userId },
                data: {
                  subscriptionType: 'FREE',
                  seatType: null,
                  organizationId: null
                }
              });
            }

            // Mark seat as canceled
            await tx.seatSubscription.update({
              where: { id: seat.id },
              data: {
                status: 'CANCELED',
                canceledAt: new Date(),
                userId: null
              }
            });
          });
        }
      }

      // Update remaining active seats with new period dates
      await prisma.seatSubscription.updateMany({
        where: {
          organizationSubscriptionId: orgSubscription.id,
          seatType,
          status: 'ACTIVE',
          stripeSubscriptionId: {
            startsWith: invoice.subscription
          }
        },
        data: {
          currentPeriodStart: new Date(item.current_period_start * 1000),
          currentPeriodEnd: new Date(item.current_period_end * 1000),
          cancelAtPeriodEnd: stripeSubscription.cancel_at_period_end,
        }
      });
    }

    console.log(`Successfully updated seat quantities for organization: ${orgSubscription.id}`);

  } catch (error) {
    console.error('Error handling subscription quantity update:', error);
  }
};

const getExpiringSubscriptions = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { days = 7 } = req.query;
  const expirationDate = new Date();
  expirationDate.setDate(expirationDate.getDate() + Number(days));

  const expiringIndividualSubs = await prisma.individualSubscription.findMany({
    where: {
      status: 'ACTIVE',
      currentPeriodEnd: {
        lte: expirationDate
      }
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true
        }
      }
    }
  });

  const expiringOrgSubs = await prisma.organizationSubscription.findMany({
    where: {
      status: 'ACTIVE',
      currentPeriodEnd: {
        lte: expirationDate
      }
    },
    include: {
      owner: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true
        }
      },
      organization: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });

  const expiringSeatSubs = await prisma.seatSubscription.findMany({
    where: {
      status: 'ACTIVE',
      currentPeriodEnd: {
        lte: expirationDate
      }
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true
        }
      },
      organizationSubscription: {
        include: {
          owner: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true
            }
          },
          organization: {
            select: {
              id: true,
              name: true
            }
          }
        }
      }
    }
  });

  responseHandler.success(res, 'Expiring subscriptions retrieved successfully', {
    expiringIn: `${days} days`,
    individualSubscriptions: expiringIndividualSubs,
    organizationSubscriptions: expiringOrgSubs,
    seatSubscriptions: expiringSeatSubs,
    totalCount: expiringIndividualSubs.length + expiringOrgSubs.length + expiringSeatSubs.length
  });
});

const getOrganizationSeatDetails = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { organizationSubscriptionId } = req.params;
  const userId = req.user!.userId;

  const organizationSubscription = await prisma.organizationSubscription.findUnique({
    where: { id: organizationSubscriptionId },
    include: {
      owner: true,
      organization: true,
      seatSubscriptions: {
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              isActive: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }
    }
  });

  if (!organizationSubscription) {
    return responseHandler.notFound(res, 'Organization subscription not found');
  }

  if (organizationSubscription.ownerId !== userId) {
    return responseHandler.forbidden(res, 'Not authorized to view this organization subscription');
  }

  const seatCounts = await getOrganizationSeatCounts(organizationSubscriptionId);

  responseHandler.success(res, 'Organization seat details retrieved successfully', {
    organization: organizationSubscription,
    seatCounts,
    totalSeats: seatCounts.ADVANCED + seatCounts.LIMITED
  });
});

const syncSubscriptionWithStripeManually = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { subscriptionId } = req.body;
  const userId = req.user!.userId;

  // Verify user has permission to sync this subscription
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      organizationOwnership: {
        where: { status: 'ACTIVE' }
      }
    }
  });

  if (!user || !user.organizationOwnership.length) {
    return responseHandler.forbidden(res, 'Not authorized to sync subscriptions');
  }

  try {
    const result = await syncSubscriptionWithStripe(subscriptionId);
    responseHandler.success(res, 'Subscription synced successfully', result);
  } catch (error) {
    console.error('Error syncing subscription:', error);
    return responseHandler.error(res, 'Failed to sync subscription');
  }
});

const getPaymentMethods = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { stripeCustomerId: true }
  });

  if (!user?.stripeCustomerId) {
    return responseHandler.success(res, 'No payment methods found', []);
  }

  const paymentMethods = await stripe.paymentMethods.list({
    customer: user.stripeCustomerId,
    type: 'card'
  });

  // Get the default payment method
  const customer = await stripe.customers.retrieve(user.stripeCustomerId);
  const defaultPaymentMethodId = (customer as any).invoice_settings?.default_payment_method;

  const formattedPaymentMethods = paymentMethods.data.map(pm => ({
    id: pm.id,
    type: pm.type,
    card: pm.card,
    isDefault: pm.id === defaultPaymentMethodId
  }));

  responseHandler.success(res, 'Payment methods retrieved successfully', formattedPaymentMethods);
});

const getBillingSubscriptions = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      individualSubscription: true,
      organizationOwnership: true,
      seatSubscriptions: true
    }
  });

  if (!user) {
    return responseHandler.notFound(res, 'User not found');
  }

  const subscriptions: any[] = [];

  // Add individual subscription
  if (user.individualSubscription) {
    subscriptions.push({
      id: user.individualSubscription.stripeSubscriptionId,
      type: 'individual',
      status: user.individualSubscription.status.toLowerCase(),
      priceId: user.individualSubscription.stripePriceId,
      amount: 2900, // $29.00 in cents
      currency: 'usd',
      interval: 'month',
      currentPeriodEnd: user.individualSubscription.currentPeriodEnd,
      cancelAtPeriodEnd: user.individualSubscription.cancelAtPeriodEnd
    });
  }

  // Add organization subscriptions
  for (const orgSub of user.organizationOwnership) {
    subscriptions.push({
      id: orgSub.stripeSubscriptionId,
      type: 'organization',
      status: orgSub.status.toLowerCase(),
      priceId: orgSub.stripePriceId,
      amount: 2900, // $29.00 in cents
      currency: 'usd',
      interval: 'month',
      currentPeriodEnd: orgSub.currentPeriodEnd,
      cancelAtPeriodEnd: orgSub.cancelAtPeriodEnd
    });
  }

  // Add seat subscriptions (group by organization and seat type)
  const seatSubsByOrg = await prisma.seatSubscription.findMany({
    where: {
      organizationSubscription: {
        ownerId: userId
      },
      status: 'ACTIVE'
    },
    include: {
      organizationSubscription: {
        include: {
          organization: true
        }
      }
    }
  });

  // Group seat subscriptions by organization and seat type
  const groupedSeats = seatSubsByOrg.reduce((acc, seatSub) => {
    const key = `${seatSub.organizationSubscriptionId}_${seatSub.seatType}`;
    if (!acc[key]) {
      acc[key] = {
        organizationSubscriptionId: seatSub.organizationSubscriptionId,
        organizationName: seatSub.organizationSubscription.organization?.name || 'Organization',
        seatType: seatSub.seatType,
        quantity: 0,
        stripeSubscriptionId: seatSub.stripeSubscriptionId,
        currentPeriodEnd: seatSub.currentPeriodEnd,
        cancelAtPeriodEnd: seatSub.cancelAtPeriodEnd
      };
    }
    acc[key].quantity += seatSub.quantity;
    return acc;
  }, {} as Record<string, any>);

  // Add grouped seat subscriptions
  Object.values(groupedSeats).forEach((groupedSeat: any) => {
    subscriptions.push({
      id: groupedSeat.stripeSubscriptionId,
      type: 'seat',
      status: 'active',
      priceId: '', // Will be determined by seat type
      amount: groupedSeat.seatType === 'ADVANCED' ? 2900 : 1499,
      currency: 'usd',
      interval: 'month',
      currentPeriodEnd: groupedSeat.currentPeriodEnd,
      cancelAtPeriodEnd: groupedSeat.cancelAtPeriodEnd,
      seatType: groupedSeat.seatType,
      quantity: groupedSeat.quantity,
      organizationSubscriptionId: groupedSeat.organizationSubscriptionId,
      organizationName: groupedSeat.organizationName,
      canEdit: true
    });
  });

  responseHandler.success(res, 'Subscriptions retrieved successfully', subscriptions);
});

const setDefaultPaymentMethod = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  const { paymentMethodId } = req.body;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { stripeCustomerId: true }
  });

  if (!user?.stripeCustomerId) {
    return responseHandler.badRequest(res, 'No Stripe customer found');
  }

  await stripe.customers.update(user.stripeCustomerId, {
    invoice_settings: {
      default_payment_method: paymentMethodId
    }
  });

  responseHandler.success(res, 'Default payment method updated successfully');
});

const deletePaymentMethod = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { paymentMethodId } = req.params;

  await stripe.paymentMethods.detach(paymentMethodId);

  responseHandler.success(res, 'Payment method deleted successfully');
});

const createSetupIntent = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { stripeCustomerId: true }
  });

  if (!user?.stripeCustomerId) {
    return responseHandler.badRequest(res, 'No Stripe customer found');
  }

  const setupIntent = await stripe.setupIntents.create({
    customer: user.stripeCustomerId,
    payment_method_types: ['card']
  });

  responseHandler.success(res, 'Setup intent created successfully', { setupIntent });
});

export {
  createIndividualCheckout,
  createOrganizationCheckout,
  createSeatCheckout,
  createMultipleSeatCheckout,
  getSubscriptionDetails,
  createCustomerPortal,
  cancelUserSubscription,
  reactivateUserSubscription,
  assignSeatToUser,
  unassignSeat,
  getOrganizationSeats,
  stripeWebhook,
  getExpiringSubscriptions,
  getOrganizationSeatDetails,
  syncSubscriptionWithStripeManually,
  getPaymentMethods,
  getBillingSubscriptions,
  setDefaultPaymentMethod,
  deletePaymentMethod,
  createSetupIntent
};