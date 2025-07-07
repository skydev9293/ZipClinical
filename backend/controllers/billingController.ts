import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { responseHandler } from '../utils/response';
import { catchAsync } from '../middlewares/errorHandler';
import { MESSAGES } from '../constants';
import {
  createIndividualCheckoutSession,
  createOrganizationOwnerCheckoutSession,
  createSeatCheckoutSession,
  createCustomerPortalSession,
  cancelSubscription,
  reactivateSubscription,
  hasActiveSubscription,
  getUserSubscriptionDetails,
  processSuccessfulCheckout,
  verifyWebhookSignature,
  logWebhookEvent,
  markWebhookEventProcessed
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
  const signature = req.headers['stripe-signature'] as string;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

  if (!signature) {
    return responseHandler.badRequest(res, 'Missing stripe signature');
  }

  try {
    const event = verifyWebhookSignature(req.body, signature, webhookSecret);
    
    await logWebhookEvent(event);

    switch (event.type) {
      case 'checkout.session.completed':
        const session = event.data.object;
        await processSuccessfulCheckout(session);
        break;

      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        break;

      case 'invoice.payment_succeeded':
      case 'invoice.payment_failed':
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

export {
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
  stripeWebhook
};