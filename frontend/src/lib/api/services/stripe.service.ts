import { apiClient } from '../client'

export interface IndividualSubscription {
  id: string
  userId: string
  stripeCustomerId: string
  stripeSubscriptionId: string
  stripePriceId: string
  stripeProductId: string
  status: string
  currentPeriodStart: string
  currentPeriodEnd: string
  cancelAtPeriodEnd: boolean
  canceledAt?: string
  trialStart?: string
  trialEnd?: string
  metadata?: Record<string, any>
  createdAt: string
  updatedAt: string
}
export interface CreateMultipleSeatCheckoutData {
  organizationSubscriptionId: string;
  seats: Array<{ type: 'ADVANCED' | 'LIMITED'; quantity: number }>;
  promoCode?: string;
  successUrl: string;
  cancelUrl: string;
}

export interface SeatPurchaseSummary {
  advancedSeats: number;
  limitedSeats: number;
  subtotal: number;
  discount: number;
  total: number;
  monthlyTotal: number;
}
export interface OrganizationSubscription {
  id: string
  ownerId: string
  organizationId?: string
  stripeCustomerId: string
  stripeSubscriptionId: string
  stripePriceId: string
  stripeProductId: string
  status: string
  currentPeriodStart: string
  currentPeriodEnd: string
  cancelAtPeriodEnd: boolean
  canceledAt?: string
  trialStart?: string
  trialEnd?: string
  metadata?: Record<string, any>
  createdAt: string
  updatedAt: string
  organization?: {
    id: string
    name: string
  }
  seatSubscriptions?: SeatSubscription[]
}

export interface SeatSubscription {
  id: string
  organizationSubscriptionId: string
  userId?: string
  seatType: 'ADVANCED' | 'LIMITED'
  stripeCustomerId: string
  stripeSubscriptionId: string
  stripePriceId: string
  stripeProductId: string
  status: string
  currentPeriodStart: string
  currentPeriodEnd: string
  cancelAtPeriodEnd: boolean
  canceledAt?: string
  trialStart?: string
  trialEnd?: string
  metadata?: Record<string, any>
  createdAt: string
  updatedAt: string
  user?: {
    id: string
    email: string
    firstName: string
    lastName: string
    isActive: boolean
  }
}

export interface UserSubscriptionDetails {
  id: string
  email: string
  firstName: string
  lastName: string
  subscriptionType: string
  seatType?: string
  stripeCustomerId?: string
  individualSubscription?: IndividualSubscription
  organizationOwnership?: OrganizationSubscription[]
  seatSubscriptions?: SeatSubscription[]
}

export interface CheckoutSession {
  sessionId: string
  url: string
}

export interface CustomerPortalSession {
  url: string
}

export interface CreateIndividualCheckoutData {
  successUrl: string
  cancelUrl: string
}

export interface CreateOrganizationCheckoutData {
  organizationName: string
  successUrl: string
  cancelUrl: string
}

export interface CreateSeatCheckoutData {
  organizationSubscriptionId: string
  seatType: 'ADVANCED' | 'LIMITED'
  quantity: number
  successUrl: string
  cancelUrl: string
}

export interface CustomerPortalData {
  returnUrl: string
}

export interface CancelSubscriptionData {
  subscriptionId: string
  cancelAtPeriodEnd?: boolean
}

export interface ReactivateSubscriptionData {
  subscriptionId: string
}

export interface AssignSeatData {
  seatSubscriptionId: string
  userId: string
}

export interface UnassignSeatData {
  seatSubscriptionId: string
}

export interface SubscriptionDetailsResponse {
  user: UserSubscriptionDetails
  hasActiveSubscription: boolean
}

export interface OrganizationSeatsResponse {
  organizations: OrganizationSubscription[]
}

export interface ManageSeatsData {
  organizationSubscriptionId: string;
  seatChanges: {
    advanced: number; // Can be positive (add) or negative (remove)
    limited: number;  // Can be positive (add) or negative (remove)
  };
  promoCode?: string;
}

export interface CancelSeatsData {
  organizationSubscriptionId: string;
  seatType: 'ADVANCED' | 'LIMITED';
  quantity: number;
}

export interface SeatManagementResult {
  addSession?: {
    sessionId: string;
    url: string;
  };
  removedSeats?: Array<{
    id: string;
    seatType: string;
    status: string;
  }>;
}

export class StripeService {
  async getSubscriptionDetails(): Promise<SubscriptionDetailsResponse> {
    const response = await apiClient.get<SubscriptionDetailsResponse>('/billing/subscription')
    return response.data!
  }

  async createIndividualCheckout(data: CreateIndividualCheckoutData): Promise<CheckoutSession> {
    const response = await apiClient.post<CheckoutSession>('/billing/checkout/individual', data)
    return response.data!
  }

  async createOrganizationCheckout(data: CreateOrganizationCheckoutData): Promise<CheckoutSession> {
    const response = await apiClient.post<CheckoutSession>('/billing/checkout/organization', data)
    return response.data!
  }

  async createSeatCheckout(data: CreateSeatCheckoutData): Promise<CheckoutSession> {
    const response = await apiClient.post<CheckoutSession>('/billing/checkout/seats', data)
    return response.data!
  }

  async createCustomerPortal(data: CustomerPortalData): Promise<CustomerPortalSession> {
    const response = await apiClient.post<CustomerPortalSession>('/billing/customer-portal', data)
    return response.data!
  }

  async cancelSubscription(data: CancelSubscriptionData): Promise<void> {
    await apiClient.post('/billing/subscription/cancel', data)
  }

  async reactivateSubscription(data: ReactivateSubscriptionData): Promise<void> {
    await apiClient.post('/billing/subscription/reactivate', data)
  }

  async getOrganizationSeats(): Promise<OrganizationSeatsResponse> {
    const response = await apiClient.get<OrganizationSeatsResponse>('/billing/organization/seats')
    return response.data!
  }

  async assignSeatToUser(data: AssignSeatData): Promise<{ seat: SeatSubscription }> {
    const response = await apiClient.post<{ seat: SeatSubscription }>('/billing/seats/assign', data)
    return response.data!
  }

  async unassignSeat(data: UnassignSeatData): Promise<{ seat: SeatSubscription }> {
    const response = await apiClient.post<{ seat: SeatSubscription }>('/billing/seats/unassign', data)
    return response.data!
  }

  async redirectToCheckout(sessionId: string): Promise<void> {
    window.location.href = `/checkout?session_id=${sessionId}`
  }

  async redirectToCustomerPortal(url: string): Promise<void> {
    window.location.href = url
  }

  async hasActiveSubscription(): Promise<boolean> {
    const details = await this.getSubscriptionDetails()
    return details.hasActiveSubscription
  }

  async getUserSubscriptionType(): Promise<string> {
    const details = await this.getSubscriptionDetails()
    return details.user.subscriptionType
  }

  async getUserSeatType(): Promise<string | undefined> {
    const details = await this.getSubscriptionDetails()
    return details.user.seatType
  }

  async isIndividualSubscriber(): Promise<boolean> {
    const details = await this.getSubscriptionDetails()
    return details.user.subscriptionType === 'INDIVIDUAL'
  }

  async isOrganizationOwner(): Promise<boolean> {
    const details = await this.getSubscriptionDetails()
    return details.user.subscriptionType === 'ORGANIZATION_OWNER'
  }

  async isOrganizationMember(): Promise<boolean> {
    const details = await this.getSubscriptionDetails()
    return details.user.subscriptionType === 'ORGANIZATION_MEMBER'
  }

  async hasAdvancedAccess(): Promise<boolean> {
    const details = await this.getSubscriptionDetails()
    return (
      details.user.subscriptionType === 'INDIVIDUAL' ||
      details.user.subscriptionType === 'ORGANIZATION_OWNER' ||
      (details.user.subscriptionType === 'ORGANIZATION_MEMBER' && details.user.seatType === 'ADVANCED')
    )
  }

  async hasLimitedAccess(): Promise<boolean> {
    const details = await this.getSubscriptionDetails()
    return (
      details.user.subscriptionType === 'ORGANIZATION_MEMBER' && 
      details.user.seatType === 'LIMITED'
    )
  }

  async getAvailableSeats(organizationSubscriptionId: string): Promise<SeatSubscription[]> {
    const seats = await this.getOrganizationSeats()
    const organization = seats.organizations.find(org => org.id === organizationSubscriptionId)
    return organization?.seatSubscriptions?.filter(seat => !seat.userId && seat.status === 'ACTIVE') || []
  }

  async getAssignedSeats(organizationSubscriptionId: string): Promise<SeatSubscription[]> {
    const seats = await this.getOrganizationSeats()
    const organization = seats.organizations.find(org => org.id === organizationSubscriptionId)
    return organization?.seatSubscriptions?.filter(seat => seat.userId && seat.status === 'ACTIVE') || []
  }

async createMultipleSeatCheckout(data: CreateMultipleSeatCheckoutData): Promise<CheckoutSession> {
    const response = await apiClient.post<CheckoutSession>('/billing/checkout/seats/multiple', data)
    return response.data!
  }

  calculateSeatPricing(
    advancedQuantity: number, 
    limitedQuantity: number, 
    promoCode?: string
  ): SeatPurchaseSummary {
    const ADVANCED_PRICE = 29;
    const LIMITED_PRICE = 14.99;
    
    const advancedTotal = advancedQuantity * ADVANCED_PRICE;
    const limitedTotal = limitedQuantity * LIMITED_PRICE;
    const subtotal = advancedTotal + limitedTotal;
    
    // Calculate discount (50% for SAVE50 promo code)
    let discount = 0;
    if (promoCode?.toLowerCase() === 'save50') {
      discount = subtotal * 0.5;
    }
    
    const total = subtotal - discount;
    
    return {
      advancedSeats: advancedQuantity,
      limitedSeats: limitedQuantity,
      subtotal,
      discount,
      total,
      monthlyTotal: total // Since these are monthly subscriptions
    };
  }

  async purchaseMultipleSeats(
    organizationSubscriptionId: string,
    advancedQuantity: number,
    limitedQuantity: number,
    promoCode?: string,
    successUrl?: string,
    cancelUrl?: string
  ): Promise<CheckoutSession> {
    const seats = [];
    
    if (advancedQuantity > 0) {
      seats.push({ type: 'ADVANCED' as const, quantity: advancedQuantity });
    }
    
    if (limitedQuantity > 0) {
      seats.push({ type: 'LIMITED' as const, quantity: limitedQuantity });
    }
    
    if (seats.length === 0) {
      throw new Error('At least one seat must be selected');
    }
    
    return await this.createMultipleSeatCheckout({
      organizationSubscriptionId,
      seats,
      promoCode,
      successUrl: successUrl || `${window.location.origin}/billing/success`,
      cancelUrl: cancelUrl || `${window.location.origin}/billing/cancel`
    });
  }

  // Enhanced utility methods
  async getOrganizationSeatsSummary(organizationSubscriptionId: string): Promise<{
    totalSeats: number;
    advancedSeats: number;
    limitedSeats: number;
    activeSeats: number;
    availableSeats: number;
    assignedSeats: number;
    monthlyCost: number;
  }> {
    const seats = await this.getOrganizationSeats();
    const organization = seats.organizations.find(org => org.id === organizationSubscriptionId);
    
    if (!organization) {
      return {
        totalSeats: 0,
        advancedSeats: 0,
        limitedSeats: 0,
        activeSeats: 0,
        availableSeats: 0,
        assignedSeats: 0,
        monthlyCost: 0
      };
    }
    
    const allSeats = organization.seatSubscriptions || [];
    const activeSeats = allSeats.filter(seat => seat.status === 'ACTIVE');
    const advancedSeats = activeSeats.filter(seat => seat.seatType === 'ADVANCED');
    const limitedSeats = activeSeats.filter(seat => seat.seatType === 'LIMITED');
    const assignedSeats = activeSeats.filter(seat => seat.userId);
    const availableSeats = activeSeats.filter(seat => !seat.userId);
    
    const monthlyCost = (advancedSeats.length * 29) + (limitedSeats.length * 14.99);
    
    return {
      totalSeats: allSeats.length,
      advancedSeats: advancedSeats.length,
      limitedSeats: limitedSeats.length,
      activeSeats: activeSeats.length,
      availableSeats: availableSeats.length,
      assignedSeats: assignedSeats.length,
      monthlyCost
    };
  }


  async getTotalSeatsCount(organizationSubscriptionId: string): Promise<{ advanced: number; limited: number; total: number }> {
    const seats = await this.getOrganizationSeats()
    const organization = seats.organizations.find(org => org.id === organizationSubscriptionId)
    const allSeats = organization?.seatSubscriptions || []
    
    const advanced = allSeats.filter(seat => seat.seatType === 'ADVANCED' && seat.status === 'ACTIVE').length
    const limited = allSeats.filter(seat => seat.seatType === 'LIMITED' && seat.status === 'ACTIVE').length
    
    return {
      advanced,
      limited,
      total: advanced + limited
    }
  }

  async manageSeats(data: ManageSeatsData): Promise<SeatManagementResult> {
    const response = await apiClient.post<SeatManagementResult>('/billing/seats/manage', data)
    return response.data!
  }

  async cancelSeats(data: CancelSeatsData): Promise<{ cancelledSeats: Array<{ id: string; seatType: string; status: string }> }> {
    const response = await apiClient.post<{ cancelledSeats: Array<{ id: string; seatType: string; status: string }> }>('/billing/seats/cancel', data)
    return response.data!
  }

  async updateSeatCounts(
    organizationSubscriptionId: string,
    currentAdvanced: number,
    currentLimited: number,
    newAdvanced: number,
    newLimited: number,
    promoCode?: string
  ): Promise<SeatManagementResult> {
    const seatChanges = {
      advanced: newAdvanced - currentAdvanced,
      limited: newLimited - currentLimited
    };

    return await this.manageSeats({
      organizationSubscriptionId,
      seatChanges,
      promoCode
    });
  }

}

export const stripeService = new StripeService()