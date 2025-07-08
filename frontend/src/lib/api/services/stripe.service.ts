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
}

export const stripeService = new StripeService()