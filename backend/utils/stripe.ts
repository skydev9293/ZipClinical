import Stripe from 'stripe';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-06-30.basil',
});

export const STRIPE_PRICE_IDS = {
  INDIVIDUAL: process.env.STRIPE_INDIVIDUAL_PRICE_ID!,
  ORGANIZATION_OWNER: process.env.STRIPE_ORGANIZATION_OWNER_PRICE_ID!,
  ADVANCED_SEAT: process.env.STRIPE_ADVANCED_SEAT_PRICE_ID!,
  LIMITED_SEAT: process.env.STRIPE_LIMITED_SEAT_PRICE_ID!,
} as const;

interface SeatItem {
  type: 'ADVANCED' | 'LIMITED';
  quantity: number;
}
const SEAT_PRICE_IDS = {
  ADVANCED: process.env.STRIPE_ADVANCED_SEAT_PRICE_ID!,
  LIMITED: process.env.STRIPE_LIMITED_SEAT_PRICE_ID!,
};

const PROMO_CODES = {
  'SAVE50': process.env.STRIPE_50_PERCENT_COUPON_ID!,
  'save50': process.env.STRIPE_50_PERCENT_COUPON_ID!,
};

export interface CreateCheckoutSessionParams {
  priceId: string;
  successUrl: string;
  cancelUrl: string;
  customerId?: string;
  metadata?: Record<string, string>;
  allowPromoCodes?: boolean;
  mode?: 'payment' | 'setup' | 'subscription';
  quantity?: number;
}

export interface CreateCustomerParams {
  email: string;
  name?: string;
  metadata?: Record<string, string>;
}

export interface SubscriptionData {
  subscriptionId: string;
  customerId: string;
  priceId: string;
  productId: string;
  status: string;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  canceledAt?: Date;
  trialStart?: Date;
  trialEnd?: Date;
  metadata?: Record<string, any>;
}

export async function createStripeCustomer(params: CreateCustomerParams): Promise<Stripe.Customer> {
  try {
    const customer = await stripe.customers.create({
      email: params.email,
      name: params.name,
      metadata: params.metadata || {},
    });

    return customer;
  } catch (error) {
    console.error('Error creating Stripe customer:', error);
    throw new Error('Failed to create Stripe customer');
  }
}

export async function getOrCreateStripeCustomer(
  userId: string,
  email: string,
  name?: string
): Promise<string> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { stripeCustomerId: true },
    });

    if (user?.stripeCustomerId) {
      return user.stripeCustomerId;
    }

    const customer = await createStripeCustomer({
      email,
      name,
      metadata: { userId },
    });

    await prisma.user.update({
      where: { id: userId },
      data: { stripeCustomerId: customer.id },
    });

    return customer.id;
  } catch (error) {
    console.error('Error getting or creating Stripe customer:', error);
    throw new Error('Failed to get or create Stripe customer');
  }
}

export async function updateStripeCustomer(
  customerId: string,
  updateData: Partial<CreateCustomerParams>
): Promise<Stripe.Customer> {
  try {
    const customer = await stripe.customers.update(customerId, {
      email: updateData.email,
      name: updateData.name,
      metadata: updateData.metadata,
    });

    return customer;
  } catch (error) {
    console.error('Error updating Stripe customer:', error);
    throw new Error('Failed to update Stripe customer');
  }
}

export async function createIndividualCheckoutSession(
  userId: string,
  email: string,
  successUrl: string,
  cancelUrl: string,
  name?: string
): Promise<Stripe.Checkout.Session> {
  try {
    const customerId = await getOrCreateStripeCustomer(userId, email, name);

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      mode: 'subscription',
      line_items: [
        {
          price: STRIPE_PRICE_IDS.INDIVIDUAL,
          quantity: 1,
        },
      ],
      success_url: successUrl,
      cancel_url: cancelUrl,
      allow_promotion_codes: true,
      metadata: {
        userId,
        subscriptionType: 'individual',
      },
    });

    return session;
  } catch (error) {
    console.error('Error creating individual checkout session:', error);
    throw new Error('Failed to create checkout session');
  }
}

export async function createOrganizationOwnerCheckoutSession(
  userId: string,
  email: string,
  organizationName: string,
  successUrl: string,
  cancelUrl: string,
  name?: string
): Promise<Stripe.Checkout.Session> {
  try {
    const customerId = await getOrCreateStripeCustomer(userId, email, name);

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      mode: 'subscription',
      line_items: [
        {
          price: STRIPE_PRICE_IDS.ORGANIZATION_OWNER,
          quantity: 1,
        },
      ],
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        userId,
        subscriptionType: 'organization',
        organizationName,
      },
    });

    return session;
  } catch (error) {
    console.error('Error creating organization owner checkout session:', error);
    throw new Error('Failed to create organization checkout session');
  }
}

export async function createSeatCheckoutSession(
  organizationSubscriptionId: string,
  seatType: 'ADVANCED' | 'LIMITED',
  quantity: number,
  successUrl: string,
  cancelUrl: string
): Promise<Stripe.Checkout.Session> {
  try {
    const orgSub = await prisma.organizationSubscription.findUnique({
      where: { id: organizationSubscriptionId },
      include: { owner: true },
    });

    if (!orgSub || !orgSub.owner.stripeCustomerId) {
      throw new Error('Organization subscription or customer not found');
    }

    const priceId = seatType === 'ADVANCED'
      ? STRIPE_PRICE_IDS.ADVANCED_SEAT
      : STRIPE_PRICE_IDS.LIMITED_SEAT;

    const session = await stripe.checkout.sessions.create({
      customer: orgSub.owner.stripeCustomerId,
      payment_method_types: ['card'],
      mode: 'subscription',
      line_items: [
        {
          price: priceId,
          quantity,
        },
      ],
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        organizationSubscriptionId,
        seatType,
        quantity: quantity.toString(),
      },
    });

    return session;
  } catch (error) {
    console.error('Error creating seat checkout session:', error);
    throw new Error('Failed to create seat checkout session');
  }
}

export function parseSubscriptionData(subscription: Stripe.Subscription): SubscriptionData {
  return {
    subscriptionId: subscription.id,
    customerId: subscription.customer as string,
    priceId: subscription.items.data[0].price.id,
    productId: subscription.items.data[0].price.product as string,
    status: subscription.status,
    currentPeriodStart: new Date(subscription.items.data[0].current_period_start * 1000),
    currentPeriodEnd: new Date(subscription.items.data[0].current_period_end * 1000),
    cancelAtPeriodEnd: subscription.cancel_at_period_end,
    canceledAt: subscription.canceled_at ? new Date(subscription.canceled_at * 1000) : undefined,
    trialStart: subscription.trial_start ? new Date(subscription.trial_start * 1000) : undefined,
    trialEnd: subscription.trial_end ? new Date(subscription.trial_end * 1000) : undefined,
    metadata: subscription.metadata,
  };
}

export async function processSuccessfulCheckout(session: Stripe.Checkout.Session): Promise<void> {
  try {
    if (!session.subscription || !session.metadata) {
      throw new Error('Invalid checkout session data');
    }

    const subscription = await stripe.subscriptions.retrieve(session.subscription as string);
    const subscriptionData = parseSubscriptionData(subscription);

    const { userId, subscriptionType, organizationName, organizationSubscriptionId, seatType } = session.metadata;

    if (subscriptionType === 'individual') {
      await processIndividualSubscription(userId, subscriptionData);
    } else if (subscriptionType === 'organization') {
      await processOrganizationSubscription(userId, organizationName, subscriptionData);
    } else if (organizationSubscriptionId && seatType) {
      await processSeatSubscription(organizationSubscriptionId, seatType as 'ADVANCED' | 'LIMITED', subscriptionData);
    }

  } catch (error) {
    console.error('Error processing successful checkout:', error);
    throw new Error('Failed to process checkout');
  }
}

async function processIndividualSubscription(userId: string, subscriptionData: SubscriptionData): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: { subscriptionType: 'INDIVIDUAL' },
    });

    await tx.user.update({
      where: { id: userId },
      data: {
        subscriptionType: 'INDIVIDUAL',
        stripeCustomerId: subscriptionData.customerId
      },
    });

    await tx.individualSubscription.create({
      data: {
        userId,
        stripeCustomerId: subscriptionData.customerId,
        stripeSubscriptionId: subscriptionData.subscriptionId,
        stripePriceId: subscriptionData.priceId,
        stripeProductId: subscriptionData.productId,
        status: subscriptionData.status.toUpperCase() as any,
        currentPeriodStart: subscriptionData.currentPeriodStart,
        currentPeriodEnd: subscriptionData.currentPeriodEnd,
        cancelAtPeriodEnd: subscriptionData.cancelAtPeriodEnd,
        canceledAt: subscriptionData.canceledAt,
        trialStart: subscriptionData.trialStart,
        trialEnd: subscriptionData.trialEnd,
        metadata: subscriptionData.metadata,
      },
    });

    await updateUserInLocalStorage(userId);
  });
}

async function updateUserInLocalStorage(userId: string): Promise<void> {
  try {
    const updatedUser = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        organization: true,
        role: true,
        individualSubscription: true,
        organizationOwnership: true,
        seatSubscriptions: true
      }
    });

    if (updatedUser && typeof window !== 'undefined') {
      const { password, verificationToken, resetToken, ...userForStorage } = updatedUser;
      localStorage.setItem('user', JSON.stringify(userForStorage));
    }
  } catch (error) {
    console.error('Error updating user in localStorage:', error);
  }
}

async function processOrganizationSubscription(
  userId: string,
  organizationName: string,
  subscriptionData: SubscriptionData
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    let organizationId: string | undefined;
    if (organizationName) {
      const organization = await tx.organization.create({
        data: {
          name: organizationName,
          isActive: true,
        },
      });
      organizationId = organization.id;

      await tx.user.update({
        where: { id: userId },
        data: {
          subscriptionType: 'ORGANIZATION_OWNER',
          organizationId: organization.id,
        },
      });
    } else {
      await tx.user.update({
        where: { id: userId },
        data: { subscriptionType: 'ORGANIZATION_OWNER' },
      });
    }

    await tx.organizationSubscription.create({
      data: {
        ownerId: userId,
        organizationId,
        stripeCustomerId: subscriptionData.customerId,
        stripeSubscriptionId: subscriptionData.subscriptionId,
        stripePriceId: subscriptionData.priceId,
        stripeProductId: subscriptionData.productId,
        status: subscriptionData.status.toUpperCase() as any,
        currentPeriodStart: subscriptionData.currentPeriodStart,
        currentPeriodEnd: subscriptionData.currentPeriodEnd,
        cancelAtPeriodEnd: subscriptionData.cancelAtPeriodEnd,
        canceledAt: subscriptionData.canceledAt,
        trialStart: subscriptionData.trialStart,
        trialEnd: subscriptionData.trialEnd,
        metadata: subscriptionData.metadata,
      },
    });
  });

  await updateUserInLocalStorage(userId);
}
export const createMultipleSeatCheckoutSession = async (
  organizationSubscriptionId: string,
  seats: SeatItem[],
  successUrl: string,
  cancelUrl: string,
  promoCode?: string
): Promise<Stripe.Checkout.Session> => {
  try {
    const lineItems = seats.map(item => {
      return {
        price: item.type === 'ADVANCED' ? SEAT_PRICE_IDS.ADVANCED : SEAT_PRICE_IDS.LIMITED,
        quantity: item.quantity,
      }
    })
    
    const orgSubscription = await prisma.organizationSubscription.findUnique({
      where: { id: organizationSubscriptionId },
      include: { owner: true, organization: true }
    });

    if (!orgSubscription) {
      throw new Error('Organization subscription not found');
    }

    const sessionParams: Stripe.Checkout.SessionCreateParams = {
      customer: orgSubscription.stripeCustomerId,
      mode: 'subscription',
      line_items: lineItems,
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        organizationSubscriptionId,
        type: 'multiple_seats',
        userId: orgSubscription.ownerId,
        seats: JSON.stringify(seats)
      },
      subscription_data: {
        metadata: {
          organizationSubscriptionId,
          type: 'multiple_seats',
          userId: orgSubscription.ownerId,
          seats: JSON.stringify(seats)
        },
      },
      allow_promotion_codes: true,
    };

    if (promoCode && PROMO_CODES[promoCode]) {
      sessionParams.discounts = [
        {
          coupon: PROMO_CODES[promoCode],
        },
      ];
    }

    const session = await stripe.checkout.sessions.create(sessionParams);

    return session;
  } catch (error) {
    console.error('Error creating multiple seat checkout session:', error);
    throw error;
  }
};

export const processMultipleSeatCheckout = async (session: Stripe.Checkout.Session) => {
  try {
    console.log('session ----------->', session);
    const organizationSubscriptionId = session.metadata?.organizationSubscriptionId;

    const stripeSubscription = await stripe.subscriptions.retrieve(session.subscription as string, {
      expand: ['items.data.price']
    });
    
    const orgSubscription = await prisma.organizationSubscription.findUnique({
      where: { id: organizationSubscriptionId },
      include: { owner: true, organization: true }
    });

    if (!orgSubscription) {
      throw new Error('Organization subscription not found');
    }

    for (const item of stripeSubscription.items.data) {
      const priceId = item.price.id;
      const quantity = item.quantity || 1;

      let seatType: 'ADVANCED' | 'LIMITED';
      if (priceId === SEAT_PRICE_IDS.ADVANCED) {
        seatType = 'ADVANCED';
      } else if (priceId === SEAT_PRICE_IDS.LIMITED) {
        seatType = 'LIMITED';
      } else {
        console.warn(`Unknown price ID: ${priceId}, skipping`);
        continue;
      }
      
      const existingSeatSubscription = await prisma.seatSubscription.findFirst({
        where: {
          organizationSubscriptionId: organizationSubscriptionId as string,
          seatType,
        }
      });
      
      if(existingSeatSubscription) {
        await prisma.seatSubscription.update({
          where: { id: existingSeatSubscription.id },
          data: {
            quantity: existingSeatSubscription.quantity + quantity,
            stripeSubscriptionId: stripeSubscription.id,
            stripePriceId: priceId,
            stripeProductId: item.price.product as string,
            status: stripeSubscription.status.toUpperCase() as any,
            currentPeriodStart: new Date(item.current_period_start * 1000),
            currentPeriodEnd: new Date(item.current_period_end * 1000),
            cancelAtPeriodEnd: stripeSubscription.cancel_at_period_end,
            trialStart: stripeSubscription.trial_start ? new Date(stripeSubscription.trial_start * 1000) : null,
            trialEnd: stripeSubscription.trial_end ? new Date(stripeSubscription.trial_end * 1000) : null,
            metadata: {
              ...(existingSeatSubscription.metadata as object || {}),
              lastCheckoutSessionId: session.id,
              subscriptionItemId: item.id,
              originalStripeSubscriptionId: stripeSubscription.id,
              updatedAt: new Date().toISOString(),
            },
          }
        });
        
        console.log(`Updated existing ${seatType} seat subscription. New quantity: ${existingSeatSubscription.quantity + quantity}`);
      } else {
        // Create new subscription if none exists
        await prisma.seatSubscription.create({
          data: {
            organizationSubscriptionId: organizationSubscriptionId as string,
            seatType,
            stripeCustomerId: stripeSubscription.customer as string,
            stripeSubscriptionId: stripeSubscription.id,
            stripePriceId: priceId,
            quantity,
            stripeProductId: item.price.product as string,
            status: stripeSubscription.status.toUpperCase() as any,
            currentPeriodStart: new Date(item.current_period_start * 1000),
            currentPeriodEnd: new Date(item.current_period_end * 1000),
            cancelAtPeriodEnd: stripeSubscription.cancel_at_period_end,
            trialStart: stripeSubscription.trial_start ? new Date(stripeSubscription.trial_start * 1000) : null,
            trialEnd: stripeSubscription.trial_end ? new Date(stripeSubscription.trial_end * 1000) : null,
            metadata: {
              checkoutSessionId: session.id,
              subscriptionItemId: item.id,
              originalStripeSubscriptionId: stripeSubscription.id,
              createdAt: new Date().toISOString(),
            },
          },
        });
        
        console.log(`Created new ${seatType} seat subscription with quantity: ${quantity}`);
      }
    }

    console.log(`Successfully processed ${stripeSubscription.items.data.length} subscription items`);

  } catch (error) {
    console.error('Error processing multiple seat checkout:', error);
    throw error;
  }
};

async function processSeatSubscription(
  organizationSubscriptionId: string,
  seatType: 'ADVANCED' | 'LIMITED',
  subscriptionData: SubscriptionData
): Promise<void> {
  const stripeSubscription = await stripe.subscriptions.retrieve(subscriptionData.subscriptionId, {
    expand: ['items.data.price']
  });
  
  const subscriptionItem = stripeSubscription.items.data[0];
  const quantity = subscriptionItem.quantity || 1;
  
  // Create individual seat records for each quantity
  for (let i = 0; i < quantity; i++) {
  await prisma.seatSubscription.create({
    data: {
      organizationSubscriptionId,
      seatType,
      stripeCustomerId: subscriptionData.customerId,
        stripeSubscriptionId: `${subscriptionData.subscriptionId}_${subscriptionItem.id}_${i}`, // Make unique per seat
      stripePriceId: subscriptionData.priceId,
      stripeProductId: subscriptionData.productId,
      status: subscriptionData.status.toUpperCase() as any,
      currentPeriodStart: subscriptionData.currentPeriodStart,
      currentPeriodEnd: subscriptionData.currentPeriodEnd,
      cancelAtPeriodEnd: subscriptionData.cancelAtPeriodEnd,
      canceledAt: subscriptionData.canceledAt,
      trialStart: subscriptionData.trialStart,
      trialEnd: subscriptionData.trialEnd,
        metadata: {
          ...subscriptionData.metadata,
          seatIndex: i,
          subscriptionItemId: subscriptionItem.id,
          originalStripeSubscriptionId: subscriptionData.subscriptionId, // Keep original for reference
        },
    },
  });
  }
}

export async function cancelSubscription(subscriptionId: string, cancelAtPeriodEnd: boolean = true): Promise<void> {
  try {
    await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: cancelAtPeriodEnd,
    });

    await updateSubscriptionStatus(subscriptionId, { cancelAtPeriodEnd });
  } catch (error) {
    console.error('Error canceling subscription:', error);
    throw new Error('Failed to cancel subscription');
  }
}

export async function reactivateSubscription(subscriptionId: string): Promise<void> {
  try {
    await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: false,
    });
    await updateSubscriptionStatus(subscriptionId, { cancelAtPeriodEnd: false });
  } catch (error) {
    console.error('Error reactivating subscription:', error);
    throw new Error('Failed to reactivate subscription');
  }
}

async function updateSubscriptionStatus(
  subscriptionId: string,
  updates: { status?: string; cancelAtPeriodEnd?: boolean; canceledAt?: Date }
): Promise<void> {
  const individualSub = await prisma.individualSubscription.findUnique({
    where: { stripeSubscriptionId: subscriptionId },
  });

  if (individualSub) {
    await prisma.individualSubscription.update({
      where: { stripeSubscriptionId: subscriptionId },
      data: {
        status: updates.status?.toUpperCase() as any,
        cancelAtPeriodEnd: updates.cancelAtPeriodEnd,
        canceledAt: updates.canceledAt,
      },
    });
    return;
  }

  const orgSub = await prisma.organizationSubscription.findUnique({
    where: { stripeSubscriptionId: subscriptionId },
  });

  if (orgSub) {
    await prisma.organizationSubscription.update({
      where: { stripeSubscriptionId: subscriptionId },
      data: {
        status: updates.status?.toUpperCase() as any,
        cancelAtPeriodEnd: updates.cancelAtPeriodEnd,
        canceledAt: updates.canceledAt,
      },
    });
    return;
  }

  // For seat subscriptions, find by stripeSubscriptionId that starts with the original subscription ID
  const seatSubscriptions = await prisma.seatSubscription.findMany({
    where: {
      stripeSubscriptionId: {
        startsWith: subscriptionId,
      },
    },
  });

  if (seatSubscriptions.length > 0) {
  await prisma.seatSubscription.updateMany({
      where: {
        stripeSubscriptionId: {
          startsWith: subscriptionId,
        },
      },
    data: {
      status: updates.status?.toUpperCase() as any,
      cancelAtPeriodEnd: updates.cancelAtPeriodEnd,
      canceledAt: updates.canceledAt,
    },
  });
  }
}

export async function createCustomerPortalSession(
  customerId: string,
  returnUrl: string
): Promise<Stripe.BillingPortal.Session> {
  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });

    return session;
  } catch (error) {
    console.error('Error creating customer portal session:', error);
    throw new Error('Failed to create customer portal session');
  }
}

export function verifyWebhookSignature(
  payload: string | Buffer,
  signature: string,
  secret: string
): Stripe.Event {
  try {
    return stripe.webhooks.constructEvent(payload, signature, secret);
  } catch (error) {
    console.error('Webhook signature verification failed:', error);
    throw new Error('Invalid webhook signature');
  }
}

export async function logWebhookEvent(event: Stripe.Event): Promise<void> {
  try {
    await prisma.webhookEvent.create({
      data: {
        stripeEventId: event.id,
        eventType: event.type,
        processed: false,
        data: event as any,
        processingAttempts: 0,
      },
    });
  } catch (error) {
    console.error('Error logging webhook event:', error);
  }
}

export async function markWebhookEventProcessed(eventId: string, error?: string): Promise<void> {
  try {
    await prisma.webhookEvent.update({
      where: { stripeEventId: eventId },
      data: {
        processed: !error,
        processingError: error,
        processingAttempts: { increment: 1 },
      },
    });
  } catch (err) {
    console.error('Error updating webhook event:', err);
  }
}

export async function hasActiveSubscription(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      individualSubscription: true,
      organizationOwnership: true,
      seatSubscriptions: true,
    },
  });

  if (!user) return false;

  if (user.individualSubscription?.status === 'ACTIVE') {
    return true;
  }

  if (user.organizationOwnership.some(sub => sub.status === 'ACTIVE')) {
    return true;
  }

  if (user.seatSubscriptions.some(sub => sub.status === 'ACTIVE')) {
    return true;
  }

  return false;
}

export async function getUserSubscriptionDetails(userId: string) {
  return await prisma.user.findUnique({
    where: { id: userId },
    include: {
      individualSubscription: true,
      organizationOwnership: {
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
                },
              },
            },
          },
        },
      },
      seatSubscriptions: {
        include: {
          organizationSubscription: {
            include: {
              owner: {
                select: {
                  id: true,
                  email: true,
                  firstName: true,
                  lastName: true,
                },
              },
              organization: true,
            },
          },
        },
      },
    },
  });
}

export async function getOrganizationSeatCounts(organizationSubscriptionId: string) {
  const seatCounts = await prisma.seatSubscription.groupBy({
    by: ['seatType'],
    where: {
      organizationSubscriptionId,
      status: 'ACTIVE',
    },
    _count: {
      id: true,
    },
  });

  const result = {
    ADVANCED: 0,
    LIMITED: 0,
  };

  seatCounts.forEach(count => {
    result[count.seatType] = count._count.id;
  });

  return result;
}

export async function getSubscriptionFromStripe(subscriptionId: string) {
  try {
    const subscription = await stripe.subscriptions.retrieve(subscriptionId, {
      expand: ['items.data.price']
    });
    return subscription;
  } catch (error) {
    console.error('Error retrieving subscription from Stripe:', error);
    throw new Error('Failed to retrieve subscription from Stripe');
  }
}

export async function syncSubscriptionWithStripe(subscriptionId: string) {
  try {
    const stripeSubscription = await getSubscriptionFromStripe(subscriptionId);
    
    // Find the subscription in our database
    const orgSub = await prisma.organizationSubscription.findFirst({
      where: { 
        OR: [
          { stripeSubscriptionId: subscriptionId },
          { 
            seatSubscriptions: {
              some: {
                stripeSubscriptionId: {
                  startsWith: subscriptionId
                }
              }
            }
          }
        ]
      },
      include: {
        seatSubscriptions: {
          where: { status: 'ACTIVE' }
        }
      }
    });

    if (!orgSub) {
      throw new Error('Organization subscription not found');
    }

    // Compare quantities and update if needed
    const currentCounts = await getOrganizationSeatCounts(orgSub.id);
    
    for (const item of stripeSubscription.items.data) {
      const priceId = item.price.id;
      const stripeQuantity = item.quantity || 0;
      
      let seatType: 'ADVANCED' | 'LIMITED';
      if (priceId === SEAT_PRICE_IDS.ADVANCED) {
        seatType = 'ADVANCED';
      } else if (priceId === SEAT_PRICE_IDS.LIMITED) {
        seatType = 'LIMITED';
      } else {
        continue;
      }

      const currentQuantity = currentCounts[seatType];
      
      if (stripeQuantity !== currentQuantity) {
        console.log(`Syncing ${seatType} seats: ${currentQuantity} -> ${stripeQuantity}`);
        
        if (stripeQuantity > currentQuantity) {
          // Add missing seats
          const seatsToAdd = stripeQuantity - currentQuantity;
          for (let i = 0; i < seatsToAdd; i++) {
            await prisma.seatSubscription.create({
              data: {
                organizationSubscriptionId: orgSub.id,
                seatType,
                stripeCustomerId: stripeSubscription.customer as string,
                stripeSubscriptionId: `${subscriptionId}_${item.id}_${currentQuantity + i}`,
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
                  originalStripeSubscriptionId: subscriptionId,
                  addedViaSync: true,
                },
              },
            });
          }
        } else {
          // Remove excess seats
          const seatsToRemove = currentQuantity - stripeQuantity;
          const currentSeats = orgSub.seatSubscriptions.filter(seat => 
            seat.seatType === seatType && 
            seat.stripeSubscriptionId.startsWith(subscriptionId)
          );
          
          // Sort to remove unassigned seats first
          const sortedSeats = currentSeats.sort((a, b) => {
            if (!a.userId && b.userId) return -1;
            if (a.userId && !b.userId) return 1;
            return 0;
          });

          const seatsToCancel = sortedSeats.slice(0, seatsToRemove);
          
          for (const seat of seatsToCancel) {
            await prisma.$transaction(async (tx) => {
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
      }
    }

    return {
      success: true,
      message: 'Subscription synced successfully',
      currentCounts: await getOrganizationSeatCounts(orgSub.id)
    };

  } catch (error) {
    console.error('Error syncing subscription:', error);
    throw error;
  }
}

export default stripe;