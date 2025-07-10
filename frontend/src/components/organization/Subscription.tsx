'use client';

import React, { useState, useEffect } from 'react';
import { 
  CreditCard, 
  Users, 
  Plus, 
  Minus, 
  Check, 
  Crown, 
  Building2,
  User,
  AlertCircle,
  ExternalLink,
  Settings,
  Sparkles,
  Zap,
  Shield,
  Star,
  X,
  Calendar,
} from 'lucide-react';
import { stripeService } from '../../lib/api/services/stripe.service';
import BillingManagement from './BillingManagement';

interface SubscriptionProps {
  onBack?: () => void;
}

interface SubscriptionDetails {
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    subscriptionType: string;
    seatType?: string;
    stripeCustomerId?: string;
    individualSubscription?: any;
    organizationOwnership?: any[];
    seatSubscriptions?: any[];
  };
  hasActiveSubscription: boolean;
}

const Subscription: React.FC<SubscriptionProps> = ({ onBack }) => {
  const [subscriptionDetails, setSubscriptionDetails] = useState<SubscriptionDetails | null>(null);
  const [organizationSeats, setOrganizationSeats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<'advanced' | 'limited' | 'individual' | 'organization' | null>(null);
  const [advancedQuantity, setAdvancedQuantity] = useState(1);
  const [limitedQuantity, setLimitedQuantity] = useState(1);
  const [promoCode, setPromoCode] = useState('');
  const [showPromoInput, setShowPromoInput] = useState<'advanced' | 'limited' | 'individual' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showBillingManagement, setShowBillingManagement] = useState(false);
  const [showCancelConfirmation, setShowCancelConfirmation] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // Get current user to determine if it's a personal account
  const user = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
  const currentUser = user ? JSON.parse(user) : null;
  const isPersonalAccount = !currentUser?.organizationId;

  useEffect(() => {
    loadSubscriptionData();
  }, []);

  const loadSubscriptionData = async () => {
    try {
      setLoading(true);
      const [details, seats] = await Promise.all([
        stripeService.getSubscriptionDetails(),
        // Only load organization seats if it's not a personal account
        isPersonalAccount ? Promise.resolve({ organizations: [] }) : stripeService.getOrganizationSeats().catch(() => ({ organizations: [] }))
      ]);
      
      setSubscriptionDetails(details);
      setOrganizationSeats(seats);
    } catch (error) {
      console.error('Error loading subscription data:', error);
      setError('Failed to load subscription details');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!subscriptionDetails?.user.individualSubscription) {
      setError('No active subscription found to cancel');
      return;
    }

    try {
      setCancelling(true);
      await stripeService.cancelSubscription({
        subscriptionId: subscriptionDetails.user.individualSubscription.stripeSubscriptionId,
        cancelAtPeriodEnd: true
      });
      
      // Reload subscription data to reflect changes
      await loadSubscriptionData();
      setShowCancelConfirmation(false);
      setError(null);
    } catch (error) {
      console.error('Error cancelling subscription:', error);
      setError('Failed to cancel subscription. Please try again.');
    } finally {
      setCancelling(false);
    }
  };

  const calculatePrice = (quantity: number, unitPrice: number, hasPromo: boolean = false) => {
    const subtotal = quantity * unitPrice;
    const discount = hasPromo && promoCode.toLowerCase() === 'save50' ? subtotal * 0.5 : 0;
    return {
      subtotal,
      discount,
      total: subtotal - discount
    };
  };

  const handleSeatPurchase = async (seatType: 'advanced' | 'limited') => {
    try {
      setPurchasing(seatType);
      const currentOrgSubscription = organizationSeats?.organizations?.[0];
      
      if (!currentOrgSubscription) {
        throw new Error('No organization subscription found');
      }

      const quantity = seatType === 'advanced' ? advancedQuantity : limitedQuantity;
      const advancedSeats = seatType === 'advanced' ? quantity : 0;
      const limitedSeats = seatType === 'limited' ? quantity : 0;
      
      const session = await stripeService.purchaseMultipleSeats(
        currentOrgSubscription.id,
        advancedSeats,
        limitedSeats,
        promoCode || undefined,
        `${window.location.origin}/organization-management`,
        `${window.location.origin}/organization-management`
      ).finally(() => {
        setPurchasing(null);
        loadSubscriptionData();
      });
      
      if(session.url) {
        window.location.href = session.url;
      }
    } catch (error) {
      console.error('Error purchasing seats:', error);
      setError('Failed to purchase seats');
      setPurchasing(null);
    }
  };

  const handleCustomerPortal = () => {
    setShowBillingManagement(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="max-w-5xl mx-auto px-4 py-6">
          <div className="text-center mb-6">
            <div className="h-6 bg-gray-200 rounded w-48 mx-auto mb-3 animate-pulse"></div>
            <div className="h-4 bg-gray-200 rounded w-64 mx-auto animate-pulse"></div>
          </div>
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="animate-pulse space-y-3">
              <div className="h-3 bg-gray-200 rounded w-3/4"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              <div className="h-3 bg-gray-200 rounded w-2/3"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isOrgOwner = subscriptionDetails?.user.subscriptionType === 'ORGANIZATION_OWNER';
  const hasActiveSubscription = subscriptionDetails?.hasActiveSubscription;
  const currentOrgSubscription = organizationSeats?.organizations?.[0];
  console.log('subscriptions ------------->', currentOrgSubscription?.seatSubscriptions);
  const advancedPricing = calculatePrice(advancedQuantity, 29, showPromoInput === 'advanced');
  const limitedPricing = calculatePrice(limitedQuantity, 14.99, showPromoInput === 'limited');

  return (
    <>
      {showBillingManagement && (
        <BillingManagement onClose={() => setShowBillingManagement(false)} />
      )}
      
      {/* Cancel Subscription Confirmation Modal */}
      {showCancelConfirmation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-md w-full mx-4">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                <AlertCircle className="w-5 h-5 text-red-600" />
              </div>
              <h3 className="text-lg font-bold text-gray-900">Cancel Subscription</h3>
            </div>
            
            <p className="text-gray-600 mb-6">
              Are you sure you want to cancel your subscription? You'll continue to have access until the end of your current billing period.
            </p>
            
            <div className="flex space-x-3">
              <button
                onClick={() => setShowCancelConfirmation(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Keep Subscription
              </button>
              <button
                onClick={handleCancelSubscription}
                disabled={cancelling}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center space-x-2"
              >
                {cancelling ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    <span>Cancelling...</span>
                  </>
                ) : (
                  <span>Cancel Subscription</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {isPersonalAccount ? 'Personal Subscription' : 'Subscription Management'}
          </h1>
          <p className="text-lg text-gray-600">
            {isPersonalAccount ? 'Manage your personal subscription and billing' : 'Manage your subscription and grow your team'}
          </p>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-500 rounded-lg p-4 shadow-sm">
            <div className="flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <h3 className="text-sm font-medium text-red-800">Something went wrong</h3>
                <p className="text-sm text-red-700 mt-1">{error}</p>
                <button 
                  onClick={() => setError(null)}
                  className="text-sm text-red-600 underline mt-2 hover:text-red-800 transition-colors"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Current Subscription Status */}
        {hasActiveSubscription && (
          <div className="mb-8">
            <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
              <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-4">
                <div className="flex items-center justify-between text-white">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                      <Check className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">Active Subscription</h3>
                      <p className="text-sm text-green-100">
                        {subscriptionDetails?.user.subscriptionType === 'INDIVIDUAL' && 'Individual Plan - Full Access'}
                        {subscriptionDetails?.user.subscriptionType === 'ORGANIZATION_OWNER' && 'Organization Owner - Full Access'}
                        {subscriptionDetails?.user.subscriptionType === 'ORGANIZATION_MEMBER' && `Organization Member - ${subscriptionDetails?.user.seatType} Access`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={handleCustomerPortal}
                      className="flex items-center space-x-2 px-4 py-2 bg-white/20 backdrop-blur-sm rounded-lg hover:bg-white/30 transition-all"
                    >
                      <Settings className="w-4 h-4" />
                      <span className="text-sm font-medium">Manage Billing</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                    
                    {/* Cancel Subscription Button - Only for personal accounts */}
                    {isPersonalAccount && subscriptionDetails?.user.individualSubscription && (
                      <button
                        onClick={() => setShowCancelConfirmation(true)}
                        className="flex items-center space-x-2 px-4 py-2 bg-red-500/20 backdrop-blur-sm rounded-lg hover:bg-red-500/30 transition-all"
                      >
                        <X className="w-4 h-4" />
                        <span className="text-sm font-medium">Cancel</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Personal Account Subscription Details */}
              {isPersonalAccount && subscriptionDetails?.user.individualSubscription && (
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4">
                      <div className="flex items-center space-x-3 mb-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                          <User className="w-4 h-4 text-blue-600" />
                        </div>
                        <div>
                          <h5 className="text-sm font-bold text-blue-900">Individual Plan</h5>
                          <p className="text-xs text-blue-700">Complete platform access</p>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2 text-xs text-blue-700">
                          <Check className="w-3 h-3" />
                          <span>Full AI module access</span>
                        </div>
                        <div className="flex items-center space-x-2 text-xs text-blue-700">
                          <Check className="w-3 h-3" />
                          <span>Complete ZipTasks functionality</span>
                        </div>
                        <div className="flex items-center space-x-2 text-xs text-blue-700">
                          <Check className="w-3 h-3" />
                          <span>Priority support</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4">
                      <div className="flex items-center space-x-3 mb-3">
                        <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                          <Calendar className="w-4 h-4 text-green-600" />
                        </div>
                        <div>
                          <h5 className="text-sm font-bold text-green-900">Billing Information</h5>
                          <p className="text-xs text-green-700">Current period details</p>
                        </div>
                      </div>
                      <div className="space-y-1 text-xs text-green-700">
                        <p>Status: <span className="font-medium">{subscriptionDetails.user.individualSubscription.status}</span></p>
                        <p>
                          Period: <span className="font-medium">
                            {new Date(subscriptionDetails.user.individualSubscription.currentPeriodStart).toLocaleDateString()} - {new Date(subscriptionDetails.user.individualSubscription.currentPeriodEnd).toLocaleDateString()}
                          </span>
                        </p>
                        {subscriptionDetails.user.individualSubscription.cancelAtPeriodEnd && (
                          <p className="text-red-600 font-medium">
                            Cancels at period end
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Organization Owner Seat Information */}
              {!isPersonalAccount && isOrgOwner && currentOrgSubscription && (
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                            <Crown className="w-4 h-4 text-blue-600" />
                          </div>
                          <div>
                            <h5 className="text-sm font-bold text-blue-900">Advanced Seats</h5>
                            <p className="text-xs text-blue-700">AI modules + ZipTasks</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-blue-900">
                            {currentOrgSubscription.seatSubscriptions?.filter((s: any) => s.seatType === 'ADVANCED').length ? currentOrgSubscription.seatSubscriptions?.filter((s: any) => s.seatType === 'ADVANCED')[0].quantity : 0}
                          </div>
                          <div className="text-xs text-blue-700 font-medium">$29/month each</div>
                        </div>
                      </div>
                    </div>
                    <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                            <User className="w-4 h-4 text-green-600" />
                          </div>
                          <div>
                            <h5 className="text-sm font-bold text-green-900">Limited Seats</h5>
                            <p className="text-xs text-green-700">ZipTasks only</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-green-900">
                            {currentOrgSubscription.seatSubscriptions?.filter((s: any) => s.seatType === 'LIMITED').length ? currentOrgSubscription.seatSubscriptions?.filter((s: any) => s.seatType === 'LIMITED')[0].quantity : 0}
                          </div>
                          <div className="text-xs text-green-700 font-medium">$14.99/month each</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Purchase Additional Seats - Only for Organization Owners */}
        {!isPersonalAccount && isOrgOwner && currentOrgSubscription && (
          <div className="mb-8">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Add More Team Members</h2>
              <p className="text-base text-gray-600">Choose the perfect seat type for each team member</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Advanced Seats Purchase */}
              <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-4">
                  <div className="flex items-center space-x-3 text-white">
                    <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                      <Crown className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">Advanced Seats</h3>
                      <p className="text-sm text-blue-100">Full platform access</p>
                    </div>
                  </div>
                </div>

                <div className="p-5">
                  <div className="space-y-3 mb-4">
                    <div className="flex items-center space-x-2">
                      <Sparkles className="w-4 h-4 text-blue-600" />
                      <span className="text-sm text-gray-700">Complete AI module access</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Zap className="w-4 h-4 text-blue-600" />
                      <span className="text-sm text-gray-700">Full ZipTasks functionality</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Shield className="w-4 h-4 text-blue-600" />
                      <span className="text-sm text-gray-700">Priority support</span>
                    </div>
                  </div>

                  <div className="bg-blue-50 rounded-lg p-3 mb-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-900 mb-1">$29</div>
                      <div className="text-sm text-blue-700">per seat per month</div>
                    </div>
                  </div>

                  {/* Quantity Selector */}
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Number of Advanced seats
                    </label>
                    <div className="flex items-center justify-center space-x-3">
                      <button
                        onClick={() => setAdvancedQuantity(Math.max(1, advancedQuantity - 1))}
                        className="w-8 h-8 rounded-lg border-2 border-gray-300 flex items-center justify-center hover:border-blue-500 hover:bg-blue-50 transition-all"
                      >
                        <Minus className="w-4 h-4 text-gray-600" />
                      </button>
                      <div className="w-16 text-center">
                        <span className="text-2xl font-bold text-gray-900">{advancedQuantity}</span>
                      </div>
                      <button
                        onClick={() => setAdvancedQuantity(advancedQuantity + 1)}
                        className="w-8 h-8 rounded-lg border-2 border-gray-300 flex items-center justify-center hover:border-blue-500 hover:bg-blue-50 transition-all"
                      >
                        <Plus className="w-4 h-4 text-gray-600" />
                      </button>
                    </div>
                  </div>

                  {/* Promo Code */}
                  <div className="mb-4">
                    {showPromoInput !== 'advanced' ? (
                      <button
                        onClick={() => setShowPromoInput('advanced')}
                        className="text-sm text-blue-600 hover:text-blue-700 font-medium text-center w-full"
                      >
                        + Add promo code
                      </button>
                    ) : (
                      <div className="space-y-2">
                        <input
                          type="text"
                          placeholder="Enter promo code"
                          value={promoCode}
                          onChange={(e) => setPromoCode(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        {promoCode.toLowerCase() === 'save50' && (
                          <div className="text-sm text-green-600 text-center font-medium">
                            🎉 50% discount applied!
                          </div>
                        )}
                        <button
                          onClick={() => {
                            setShowPromoInput(null);
                            setPromoCode('');
                          }}
                          className="text-xs text-gray-600 hover:text-gray-700 w-full"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Pricing Summary */}
                  <div className="bg-gray-50 rounded-lg p-3 mb-4">
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between text-gray-700">
                        <span>{advancedQuantity} × Advanced Seats</span>
                        <span>${advancedPricing.subtotal.toFixed(2)}</span>
                      </div>
                      {advancedPricing.discount > 0 && (
                        <div className="flex justify-between text-green-600">
                          <span>Promo Discount (50% off)</span>
                          <span>-${advancedPricing.discount.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="border-t border-gray-300 pt-1 flex justify-between font-bold text-gray-900">
                        <span>Monthly Total</span>
                        <span>${advancedPricing.total.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleSeatPurchase('advanced')}
                    disabled={purchasing === 'advanced'}
                    className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 px-4 rounded-lg font-medium text-sm hover:shadow-lg hover:scale-105 transition-all disabled:opacity-50 disabled:transform-none flex items-center justify-center space-x-2"
                  >
                    {purchasing === 'advanced' ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                        <span>Processing...</span>
                      </>
                    ) : (
                      <>
                        <CreditCard className="w-4 h-4" />
                        <span>Purchase {advancedQuantity} Advanced Seat{advancedQuantity > 1 ? 's' : ''}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Limited Seats Purchase */}
              <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
                <div className="bg-gradient-to-r from-green-600 to-emerald-600 p-4">
                  <div className="flex items-center space-x-3 text-white">
                    <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                      <User className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">Limited Seats</h3>
                      <p className="text-sm text-green-100">Essential task management</p>
                    </div>
                  </div>
                </div>

                <div className="p-5">
                  <div className="space-y-3 mb-4">
                    <div className="flex items-center space-x-2">
                      <Check className="w-4 h-4 text-green-600" />
                      <span className="text-sm text-gray-700">ZipTasks access</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Check className="w-4 h-4 text-green-600" />
                      <span className="text-sm text-gray-700">Task collaboration</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Check className="w-4 h-4 text-green-600" />
                      <span className="text-sm text-gray-700">Standard support</span>
                    </div>
                  </div>

                  <div className="bg-green-50 rounded-lg p-3 mb-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-900 mb-1">$14.99</div>
                      <div className="text-sm text-green-700">per seat per month</div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Number of Limited seats
                    </label>
                    <div className="flex items-center justify-center space-x-3">
                      <button
                        onClick={() => setLimitedQuantity(Math.max(1, limitedQuantity - 1))}
                        className="w-8 h-8 rounded-lg border-2 border-gray-300 flex items-center justify-center hover:border-green-500 hover:bg-green-50 transition-all"
                      >
                        <Minus className="w-4 h-4 text-gray-600" />
                      </button>
                      <div className="w-16 text-center">
                        <span className="text-2xl font-bold text-gray-900">{limitedQuantity}</span>
                      </div>
                      <button
                        onClick={() => setLimitedQuantity(limitedQuantity + 1)}
                        className="w-8 h-8 rounded-lg border-2 border-gray-300 flex items-center justify-center hover:border-green-500 hover:bg-green-50 transition-all"
                      >
                        <Plus className="w-4 h-4 text-gray-600" />
                      </button>
                    </div>
                  </div>

                  <div className="mb-4">
                    {showPromoInput !== 'limited' ? (
                      <button
                        onClick={() => setShowPromoInput('limited')}
                        className="text-sm text-green-600 hover:text-green-700 font-medium text-center w-full"
                      >
                        + Add promo code
                      </button>
                    ) : (
                      <div className="space-y-2">
                        <input
                          type="text"
                          placeholder="Enter promo code"
                          value={promoCode}
                          onChange={(e) => setPromoCode(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent"
                        />
                        {promoCode.toLowerCase() === 'save50' && (
                          <div className="text-sm text-green-600 text-center font-medium">
                            🎉 50% discount applied!
                          </div>
                        )}
                        <button
                          onClick={() => {
                            setShowPromoInput(null);
                            setPromoCode('');
                          }}
                          className="text-xs text-gray-600 hover:text-gray-700 w-full"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="bg-gray-50 rounded-lg p-3 mb-4">
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between text-gray-700">
                        <span>{limitedQuantity} × Limited Seats</span>
                        <span>${limitedPricing.subtotal.toFixed(2)}</span>
                      </div>
                      {limitedPricing.discount > 0 && (
                        <div className="flex justify-between text-green-600">
                          <span>Promo Discount (50% off)</span>
                          <span>-${limitedPricing.discount.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="border-t border-gray-300 pt-1 flex justify-between font-bold text-gray-900">
                        <span>Monthly Total</span>
                        <span>${limitedPricing.total.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleSeatPurchase('limited')}
                    disabled={purchasing === 'limited'}
                    className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white py-3 px-4 rounded-lg font-medium text-sm hover:shadow-lg hover:scale-105 transition-all disabled:opacity-50 disabled:transform-none flex items-center justify-center space-x-2"
                  >
                    {purchasing === 'limited' ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                        <span>Processing...</span>
                      </>
                    ) : (
                      <>
                        <CreditCard className="w-4 h-4" />
                        <span>Purchase {limitedQuantity} Limited Seat{limitedQuantity > 1 ? 's' : ''}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
    </>
  );
};

export default Subscription;