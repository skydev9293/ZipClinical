import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { responseHandler } from '../utils/response';
import { catchAsync } from '../middlewares/errorHandler';
import { MESSAGES } from '../constants';
import {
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
  cancelIndividualSeatSubscription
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

interface ManageSeatsRequest {
  organizationSubscriptionId: string;
  seatChanges: {
    advanced: number; // Can be positive (add) or negative (remove)
    limited: number;  // Can be positive (add) or negative (remove)
  };
  promoCode?: string;
}

interface CancelSeatsRequest {
  organizationSubscriptionId: string;
  seatType: 'ADVANCED' | 'LIMITED';
  quantity: number;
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

  const session = await createMultipleSeatCheckoutSession(
    organizationSubscriptionId,
    seats,
    successUrl,
    cancelUrl,
    promoCode
  );

  responseHandler.success(res, 'Multiple seat checkout session created successfully', { 
    sessionId: session.id,
    url: session.url 
  });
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
        
        // Handle successful recurring payments
        if (succeededInvoice.billing_reason === 'subscription_cycle') {
          await handleSuccessfulPayment(succeededInvoice);
        }
        break;

      case 'invoice.payment_failed':
        const failedInvoice = event.data.object;
        console.log(`Payment failed for subscription: ${failedInvoice.subscription}`);
        
        // Handle failed payments - you might want to notify users
        await handleFailedPayment(failedInvoice);
        break;

      case 'customer.subscription.trial_will_end':
        const trialEndingSubscription = event.data.object;
        console.log(`Trial ending soon for subscription: ${trialEndingSubscription.id}`);
        
        // Send trial ending notification
        await handleTrialEnding(trialEndingSubscription);
        break;

      case 'invoice.upcoming':
        const upcomingInvoice = event.data.object;
        console.log(`Upcoming invoice for subscription: ${upcomingInvoice.subscription}`);
        
        // Send upcoming payment notification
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

// Additional webhook handler functions
const handleSuccessfulPayment = async (invoice: any) => {
  try {
    // Update subscription status if needed
    // Send payment confirmation email
    console.log(`Payment successful for customer: ${invoice.customer}`);
  } catch (error) {
    console.error('Error handling successful payment:', error);
  }
};

const handleFailedPayment = async (invoice: any) => {
  try {
    // Send payment failure notification
    // Update user about payment issues
    console.log(`Payment failed for customer: ${invoice.customer}`);
  } catch (error) {
    console.error('Error handling failed payment:', error);
  }
};

const handleTrialEnding = async (subscription: any) => {
  try {
    // Send trial ending notification
    console.log(`Trial ending for subscription: ${subscription.id}`);
  } catch (error) {
    console.error('Error handling trial ending:', error);
  }
};

const handleUpcomingInvoice = async (invoice: any) => {
  try {
    // Send upcoming payment notification
    console.log(`Upcoming invoice for customer: ${invoice.customer}`);
  } catch (error) {
    console.error('Error handling upcoming invoice:', error);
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

const manageSeats = catchAsync(async (req: Request<{}, {}, ManageSeatsRequest>, res: Response): Promise<void> => {
  const { organizationSubscriptionId, seatChanges, promoCode } = req.body;
  const userId = req.user!.userId;

  const orgSubscription = await prisma.organizationSubscription.findUnique({
    where: { id: organizationSubscriptionId },
    include: { 
      owner: true,
      seatSubscriptions: {
        include: { user: true }
      }
    }
  });

  if (!orgSubscription) {
    return responseHandler.notFound(res, 'Organization subscription not found');
  }

  if (orgSubscription.ownerId !== userId) {
    return responseHandler.forbidden(res, 'Only organization owner can manage seats');
  }

  if (orgSubscription.status !== 'ACTIVE') {
    return responseHandler.badRequest(res, 'Organization subscription is not active');
  }

  const currentAdvanced = orgSubscription.seatSubscriptions.filter(
    seat => seat.seatType === 'ADVANCED' && seat.status === 'ACTIVE'
  );
  const currentLimited = orgSubscription.seatSubscriptions.filter(
    seat => seat.seatType === 'LIMITED' && seat.status === 'ACTIVE'
  );

  const assignedAdvanced = currentAdvanced.filter(seat => seat.userId).length;
  const assignedLimited = currentLimited.filter(seat => seat.userId).length;

  const newAdvancedCount = currentAdvanced.length + seatChanges.advanced;
  const newLimitedCount = currentLimited.length + seatChanges.limited;

  if (newAdvancedCount < 0 || newLimitedCount < 0) {
    return responseHandler.badRequest(res, 'Seat counts cannot be negative');
  }

  if (newAdvancedCount < assignedAdvanced) {
    return responseHandler.badRequest(res, 
      `Cannot reduce Advanced seats below ${assignedAdvanced} (currently assigned to users)`
    );
  }

  if (newLimitedCount < assignedLimited) {
    return responseHandler.badRequest(res, 
      `Cannot reduce Limited seats below ${assignedLimited} (currently assigned to users)`
    );
  }

  let result: any = {};

  // Handle seat additions
  if (seatChanges.advanced > 0 || seatChanges.limited > 0) {
    const seatsToAdd: Array<{ type: 'ADVANCED' | 'LIMITED'; quantity: number }> = [];
    
    if (seatChanges.advanced > 0) {
      seatsToAdd.push({ type: 'ADVANCED' as const, quantity: seatChanges.advanced });
    }
    
    if (seatChanges.limited > 0) {
      seatsToAdd.push({ type: 'LIMITED' as const, quantity: seatChanges.limited });
    }

    if (seatsToAdd.length > 0) {
      const session = await createMultipleSeatCheckoutSession(
        organizationSubscriptionId,
        seatsToAdd,
        `${req.protocol}://${req.get('host')}/organization-management?success=true`,
        `${req.protocol}://${req.get('host')}/organization-management?cancelled=true`,
        promoCode
      );

      result.addSession = {
        sessionId: session.id,
        url: session.url
      };
    }
  }

  // Handle seat removals
  if (seatChanges.advanced < 0 || seatChanges.limited < 0) {
    const removedSeats: any[] = [];

    // Remove Advanced seats
    if (seatChanges.advanced < 0) {
      const seatsToRemove = Math.abs(seatChanges.advanced);
      const unassignedAdvanced = currentAdvanced.filter(seat => !seat.userId);
      
      for (let i = 0; i < Math.min(seatsToRemove, unassignedAdvanced.length); i++) {
        const seat = unassignedAdvanced[i];
        await cancelIndividualSeatSubscription(seat.stripeSubscriptionId);
        removedSeats.push({
          id: seat.id,
          seatType: seat.seatType,
          status: 'CANCELLED'
        });
      }
    }

    // Remove Limited seats
    if (seatChanges.limited < 0) {
      const seatsToRemove = Math.abs(seatChanges.limited);
      const unassignedLimited = currentLimited.filter(seat => !seat.userId);
      
      for (let i = 0; i < Math.min(seatsToRemove, unassignedLimited.length); i++) {
        const seat = unassignedLimited[i];
        await cancelIndividualSeatSubscription(seat.stripeSubscriptionId);
        removedSeats.push({
          id: seat.id,
          seatType: seat.seatType,
          status: 'CANCELLED'
        });
      }
    }

    result.removedSeats = removedSeats;
  }

  responseHandler.success(res, 'Seat management completed successfully', result);
});

const cancelSeats = catchAsync(async (req: Request<{}, {}, CancelSeatsRequest>, res: Response): Promise<void> => {
  const { organizationSubscriptionId, seatType, quantity } = req.body;
  const userId = req.user!.userId;

  const orgSubscription = await prisma.organizationSubscription.findUnique({
    where: { id: organizationSubscriptionId },
    include: { 
      owner: true,
      seatSubscriptions: {
        include: { user: true }
      }
    }
  });

  if (!orgSubscription) {
    return responseHandler.notFound(res, 'Organization subscription not found');
  }

  if (orgSubscription.ownerId !== userId) {
    return responseHandler.forbidden(res, 'Only organization owner can cancel seats');
  }

  // Get unassigned seats of the specified type
  const unassignedSeats = orgSubscription.seatSubscriptions.filter(
    seat => seat.seatType === seatType && seat.status === 'ACTIVE' && !seat.userId
  );

  if (unassignedSeats.length < quantity) {
    return responseHandler.badRequest(res, 
      `Cannot cancel ${quantity} ${seatType.toLowerCase()} seats. Only ${unassignedSeats.length} unassigned seats available.`
    );
  }

  const cancelledSeats: Array<{ id: string; seatType: string; status: string }> = [];
  
  for (let i = 0; i < quantity; i++) {
    const seat = unassignedSeats[i];
    await cancelIndividualSeatSubscription(seat.stripeSubscriptionId);
    cancelledSeats.push({
      id: seat.id,
      seatType: seat.seatType,
      status: 'CANCELLED'
    });
  }

  responseHandler.success(res, `Successfully cancelled ${quantity} ${seatType.toLowerCase()} seats`, {
    cancelledSeats
  });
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
  manageSeats,
  cancelSeats
};