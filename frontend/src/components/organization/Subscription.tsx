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
} from 'lucide-react';
import { stripeService } from '../../lib/api/services/stripe.service';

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

  useEffect(() => {
    loadSubscriptionData();
  }, []);

  const loadSubscriptionData = async () => {
    try {
      setLoading(true);
      const [details, seats] = await Promise.all([
        stripeService.getSubscriptionDetails(),
        stripeService.getOrganizationSeats().catch(() => ({ organizations: [] }))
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

  const calculatePrice = (quantity: number, unitPrice: number, hasPromo: boolean = false) => {
    const subtotal = quantity * unitPrice;
    const discount = hasPromo && promoCode.toLowerCase() === 'save50' ? subtotal * 0.5 : 0;
    return {
      subtotal,
      discount,
      total: subtotal - discount
    };
  };

  const handleIndividualCheckout = async () => {
    try {
      setPurchasing('individual');
      const session = await stripeService.createIndividualCheckout({
        successUrl: `${window.location.origin}/billing/success`,
        cancelUrl: `${window.location.origin}/billing/cancel`
      });
      
      window.location.href = session.url;
    } catch (error) {
      console.error('Error creating individual checkout:', error);
      setError('Failed to create checkout session');
      setPurchasing(null);
    }
  };

  const handleOrganizationCheckout = async () => {
    try {
      setPurchasing('organization');
      const session = await stripeService.createOrganizationCheckout({
        organizationName: `${subscriptionDetails?.user.firstName}'s Organization`,
        successUrl: `${window.location.origin}/billing/success`,
        cancelUrl: `${window.location.origin}/billing/cancel`
      });
      
      window.location.href = session.url;
    } catch (error) {
      console.error('Error creating organization checkout:', error);
      setError('Failed to create checkout session');
      setPurchasing(null);
    }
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
      );
      
      window.location.href = session.url;
    } catch (error) {
      console.error('Error purchasing seats:', error);
      setError('Failed to purchase seats');
      setPurchasing(null);
    }
  };

  const handleCustomerPortal = async () => {
    try {
      const session = await stripeService.createCustomerPortal({
        returnUrl: window.location.href
      });
      
      window.location.href = session.url;
    } catch (error) {
      console.error('Error opening customer portal:', error);
      setError('Failed to open customer portal');
    }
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
  
  const advancedPricing = calculatePrice(advancedQuantity, 29, showPromoInput === 'advanced');
  const limitedPricing = calculatePrice(limitedQuantity, 14.99, showPromoInput === 'limited');

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Subscription Management
          </h1>
          <p className="text-lg text-gray-600">
            Manage your subscription and grow your team
          </p>
        </div>

        {/* Error Alert */}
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
                  <button
                    onClick={handleCustomerPortal}
                    className="flex items-center space-x-2 px-4 py-2 bg-white/20 backdrop-blur-sm rounded-lg hover:bg-white/30 transition-all"
                  >
                    <Settings className="w-4 h-4" />
                    <span className="text-sm font-medium">Manage Billing</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Organization Seats Overview */}
              {isOrgOwner && currentOrgSubscription && (
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h4 className="text-lg font-bold text-gray-900">Team Seats Overview</h4>
                    <div className="bg-blue-50 px-3 py-1 rounded-lg">
                      <span className="text-sm text-blue-700 font-medium">
                        Total: {currentOrgSubscription.seatSubscriptions?.length || 0} active seats
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    {/* Advanced Seats Overview */}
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
                            {currentOrgSubscription.seatSubscriptions?.filter((s: any) => s.seatType === 'ADVANCED').length || 0}
                          </div>
                          <div className="text-xs text-blue-700 font-medium">$29/month each</div>
                        </div>
                      </div>
                    </div>

                    {/* Limited Seats Overview */}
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
                            {currentOrgSubscription.seatSubscriptions?.filter((s: any) => s.seatType === 'LIMITED').length || 0}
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

        {/* Purchase Additional Seats */}
        {isOrgOwner && currentOrgSubscription && (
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

                  {/* Quantity Selector */}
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

                  {/* Promo Code */}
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

                  {/* Pricing Summary */}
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

        {/* New Subscription Plans */}
        {!hasActiveSubscription && (
          <div>
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Choose Your Plan</h2>
              <p className="text-base text-gray-600">Start your journey with the perfect plan for your needs</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-3xl mx-auto">
              {/* Individual Plan */}
              <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden transform hover:scale-105 transition-all">
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-4">
                  <div className="text-center text-white">
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-3">
                      <User className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-bold mb-1">Individual Plan</h3>
                    <p className="text-sm text-blue-100">Perfect for solo professionals</p>
                  </div>
                </div>

                <div className="p-5">
                  <div className="text-center mb-4">
                    <div className="text-3xl font-bold text-gray-900 mb-1">$29</div>
                    <div className="text-sm text-gray-600">per month</div>
                  </div>

                  <div className="space-y-3 mb-6">
                    <div className="flex items-center space-x-2">
                      <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                        <Check className="w-3 h-3 text-green-600" />
                      </div>
                      <span className="text-sm text-gray-700">Full access to AI modules</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                        <Check className="w-3 h-3 text-green-600" />
                      </div>
                      <span className="text-sm text-gray-700">Complete ZipTasks access</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                        <Check className="w-3 h-3 text-green-600" />
                      </div>
                      <span className="text-sm text-gray-700">Priority support</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                        <Star className="w-3 h-3 text-green-600" />
                      </div>
                      <span className="text-sm text-gray-700">Premium features</span>
                    </div>
                  </div>

                  {/* Promo Code for Individual */}
                  <div className="mb-4">
                    {showPromoInput !== 'individual' ? (
                      <button
                        onClick={() => setShowPromoInput('individual')}
                        className="text-sm text-blue-600 hover:text-blue-700 font-medium text-center w-full mb-3"
                      >
                        Have a promo code? (50% off available)
                      </button>
                    ) : (
                      <div className="space-y-2 mb-3">
                        <input
                          type="text"
                          placeholder="Enter promo code (try: SAVE50)"
                          value={promoCode}
                          onChange={(e) => setPromoCode(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        {promoCode.toLowerCase() === 'save50' && (
                          <div className="text-sm text-green-600 text-center font-medium">
                            🎉 50% discount applied! First month only $14.50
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

                  <button
                    onClick={handleIndividualCheckout}
                    disabled={purchasing === 'individual'}
                    className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 px-4 rounded-lg font-medium text-sm hover:shadow-lg hover:scale-105 transition-all disabled:opacity-50 disabled:transform-none"
                  >
                    {purchasing === 'individual' ? 'Processing...' : 'Start Individual Plan'}
                  </button>
                </div>
              </div>

              {/* Organization Plan */}
              <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden transform hover:scale-105 transition-all">
                <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-4">
                  <div className="text-center text-white">
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-3">
                      <Building2 className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-bold mb-1">Organization Plan</h3>
                    <p className="text-sm text-purple-100">Perfect for teams and companies</p>
                  </div>
                </div>

                <div className="p-5">
                  <div className="text-center mb-4">
                    <div className="text-3xl font-bold text-gray-900 mb-1">$29</div>
                    <div className="text-sm text-gray-600">per month</div>
                    <div className="text-xs text-purple-600 font-medium mt-1">+ additional seats</div>
                  </div>

                  <div className="space-y-3 mb-6">
                    <div className="flex items-center space-x-2">
                      <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                        <Check className="w-3 h-3 text-green-600" />
                      </div>
                      <span className="text-sm text-gray-700">Owner gets full access</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                        <Check className="w-3 h-3 text-green-600" />
                      </div>
                      <span className="text-sm text-gray-700">Purchase additional seats</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                        <Check className="w-3 h-3 text-green-600" />
                      </div>
                      <span className="text-sm text-gray-700">Advanced: $29/seat (AI + ZipTasks)</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                        <Check className="w-3 h-3 text-green-600" />
                      </div>
                      <span className="text-sm text-gray-700">Limited: $14.99/seat (ZipTasks only)</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                        <Users className="w-3 h-3 text-green-600" />
                      </div>
                      <span className="text-sm text-gray-700">Team management tools</span>
                    </div>
                  </div>

                  <button
                    onClick={handleOrganizationCheckout}
                    disabled={purchasing === 'organization'}
                    className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 px-4 rounded-lg font-medium text-sm hover:shadow-lg hover:scale-105 transition-all disabled:opacity-50 disabled:transform-none"
                  >
                    {purchasing === 'organization' ? 'Processing...' : 'Start Organization Plan'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Subscription;