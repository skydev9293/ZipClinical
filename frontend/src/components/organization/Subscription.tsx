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
  Calendar,
  DollarSign
} from 'lucide-react';
import { stripeService } from '../../lib/api/services/stripe.service';

interface SubscriptionProps {
  onBack?: () => void;
}

interface SeatQuantity {
  advanced: number;
  limited: number;
}

interface CurrentSeatCounts {
  advanced: number;
  limited: number;
  assignedAdvanced: number;
  assignedLimited: number;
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
  const [purchasing, setPurchasing] = useState(false);
  const [seatQuantities, setSeatQuantities] = useState<SeatQuantity>({ advanced: 1, limited: 0 });
  const [currentSeatCounts, setCurrentSeatCounts] = useState<CurrentSeatCounts>({ 
    advanced: 0, 
    limited: 0,
    assignedAdvanced: 0,
    assignedLimited: 0
  });
  const [promoCode, setPromoCode] = useState('');
  const [showPromoInput, setShowPromoInput] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [managementMode, setManagementMode] = useState<'purchase' | 'manage'>('purchase');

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
      
      // Calculate current seat counts
      if (seats.organizations?.[0]?.seatSubscriptions) {
        const seatSubs = seats.organizations[0].seatSubscriptions;
        const activeSeats = seatSubs.filter((s: any) => s.status === 'ACTIVE');
        const advancedSeats = activeSeats.filter((s: any) => s.seatType === 'ADVANCED');
        const limitedSeats = activeSeats.filter((s: any) => s.seatType === 'LIMITED');
        
        setCurrentSeatCounts({
          advanced: advancedSeats.length,
          limited: limitedSeats.length,
          assignedAdvanced: advancedSeats.filter((s: any) => s.userId).length,
          assignedLimited: limitedSeats.filter((s: any) => s.userId).length,
        });
        
        // Set initial quantities to current counts for management mode
        setSeatQuantities({
          advanced: advancedSeats.length,
          limited: limitedSeats.length
        });
      }
    } catch (error) {
      console.error('Error loading subscription data:', error);
      setError('Failed to load subscription details');
    } finally {
      setLoading(false);
    }
  };

  const handleQuantityChange = (type: 'advanced' | 'limited', delta: number) => {
    setSeatQuantities(prev => {
      const newValue = prev[type] + delta;
      
      // In management mode, prevent going below assigned seats
      if (managementMode === 'manage') {
        const minValue = type === 'advanced' ? currentSeatCounts.assignedAdvanced : currentSeatCounts.assignedLimited;
        return {
          ...prev,
          [type]: Math.max(minValue, newValue)
        };
      }
      
      // In purchase mode, prevent going below 0
      return {
        ...prev,
        [type]: Math.max(0, newValue)
      };
    });
  };

  const calculateTotal = () => {
    if (managementMode === 'purchase') {
      // Purchase mode: calculate cost for additional seats
      const advancedTotal = seatQuantities.advanced * 29;
      const limitedTotal = seatQuantities.limited * 14.99;
      const subtotal = advancedTotal + limitedTotal;
      
      const discount = promoCode.toLowerCase() === 'save50' ? subtotal * 0.5 : 0;
      
      return {
        subtotal,
        discount,
        total: subtotal - discount,
        advancedTotal,
        limitedTotal
      };
    } else {
      // Management mode: calculate difference from current
      const advancedDiff = seatQuantities.advanced - currentSeatCounts.advanced;
      const limitedDiff = seatQuantities.limited - currentSeatCounts.limited;
      
      const advancedTotal = Math.max(0, advancedDiff) * 29; // Only additions cost money
      const limitedTotal = Math.max(0, limitedDiff) * 14.99;
      const subtotal = advancedTotal + limitedTotal;
      
      const discount = promoCode.toLowerCase() === 'save50' ? subtotal * 0.5 : 0;
      
      return {
        subtotal,
        discount,
        total: subtotal - discount,
        advancedTotal,
        limitedTotal,
        advancedDiff,
        limitedDiff
      };
    }
  };

  const handleIndividualCheckout = async () => {
    try {
      setPurchasing(true);
      const session = await stripeService.createIndividualCheckout({
        successUrl: `${window.location.origin}/billing/success`,
        cancelUrl: `${window.location.origin}/billing/cancel`
      });
      
      window.location.href = session.url;
    } catch (error) {
      console.error('Error creating individual checkout:', error);
      setError('Failed to create checkout session');
      setPurchasing(false);
    }
  };

  const handleOrganizationCheckout = async () => {
    try {
      setPurchasing(true);
      const session = await stripeService.createOrganizationCheckout({
        organizationName: `${subscriptionDetails?.user.firstName}'s Organization`,
        successUrl: `${window.location.origin}/billing/success`,
        cancelUrl: `${window.location.origin}/billing/cancel`
      });
      
      window.location.href = session.url;
    } catch (error) {
      console.error('Error creating organization checkout:', error);
      setError('Failed to create checkout session');
      setPurchasing(false);
    }
  };

  const handleSeatPurchase = async (orgSubscriptionId: string) => {
    try {
      setPurchasing(true);
      
      if (managementMode === 'purchase') {
        const session = await stripeService.purchaseMultipleSeats(
          orgSubscriptionId,
          seatQuantities.advanced,
          seatQuantities.limited,
          promoCode || undefined,
          `${window.location.origin}/organization-management`,
          `${window.location.origin}/organization-management`
        );
        
        window.location.href = session.url;
      } else {
        // Management mode - use the new updateSeatCounts method
        const result = await stripeService.updateSeatCounts(
          orgSubscriptionId,
          currentSeatCounts.advanced,
          currentSeatCounts.limited,
          seatQuantities.advanced,
          seatQuantities.limited,
          promoCode || undefined
        );
        
        if (result.addSession) {
          // If there are seats to add, redirect to payment
          window.location.href = result.addSession.url;
        } else {
          // If only removing seats, reload data
          await loadSubscriptionData();
          setError(null);
          setPurchasing(false);
        }
      }
    } catch (error) {
      console.error('Error managing seats:', error);
      setError('Failed to manage seats');
      setPurchasing(false);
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
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Subscription Management</h1>
          <p className="text-gray-600 mt-1">Loading subscription details...</p>
        </div>
        <div className="bg-white rounded-lg shadow-sm p-8">
          <div className="animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </div>
      </div>
    );
  }

  const pricing = calculateTotal();
  const isOrgOwner = subscriptionDetails?.user.subscriptionType === 'ORGANIZATION_OWNER';
  const hasActiveSubscription = subscriptionDetails?.hasActiveSubscription;
  const currentOrgSubscription = organizationSeats?.organizations?.[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Subscription Management</h1>
        <p className="text-gray-600 mt-1">Manage your subscription and billing</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
          <div>
            <h3 className="text-sm font-medium text-red-800">Error</h3>
            <p className="text-sm text-red-600 mt-1">{error}</p>
            <button 
              onClick={() => setError(null)}
              className="text-sm text-red-600 underline mt-2"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Current Subscription Status */}
      {hasActiveSubscription && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <Check className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <h3 className="text-lg font-medium text-gray-900">Active Subscription</h3>
                  <p className="text-sm text-gray-500">
                    {subscriptionDetails?.user.subscriptionType === 'INDIVIDUAL' && 'Individual Plan'}
                    {subscriptionDetails?.user.subscriptionType === 'ORGANIZATION_OWNER' && 'Organization Owner'}
                    {subscriptionDetails?.user.subscriptionType === 'ORGANIZATION_MEMBER' && `Organization Member (${subscriptionDetails?.user.seatType})`}
                  </p>
                </div>
              </div>
              <button
                onClick={handleCustomerPortal}
                className="flex items-center space-x-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                <Settings className="w-4 h-4" />
                <span>Manage</span>
                <ExternalLink className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Organization Seats Management */}
          {isOrgOwner && currentOrgSubscription && (
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-md font-medium text-gray-900">Organization Seats</h4>
                <div className="text-sm text-gray-500">
                  Total: {currentOrgSubscription.seatSubscriptions?.length || 0} seats
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h5 className="font-medium text-blue-900">Advanced Seats</h5>
                      <p className="text-sm text-blue-700">AI modules + ZipTasks</p>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-blue-900">
                        {currentOrgSubscription.seatSubscriptions?.filter((s: any) => s.seatType === 'ADVANCED').length || 0}
                      </div>
                      <div className="text-sm text-blue-700">$29/month each</div>
                    </div>
                  </div>
                </div>

                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h5 className="font-medium text-green-900">Limited Seats</h5>
                      <p className="text-sm text-green-700">ZipTasks only</p>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-green-900">
                        {currentOrgSubscription.seatSubscriptions?.filter((s: any) => s.seatType === 'LIMITED').length || 0}
                      </div>
                      <div className="text-sm text-green-700">$14.99/month each</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Seat Management */}
              <div className="border-t border-gray-200 pt-6">
                <div className="flex items-center justify-between mb-4">
                  <h5 className="font-medium text-gray-900">Seat Management</h5>
                  <div className="flex items-center space-x-2">
                    <div className="flex bg-gray-100 rounded-lg p-1">
                      <button
                        onClick={() => {
                          setManagementMode('purchase');
                          setSeatQuantities({ advanced: 1, limited: 0 });
                        }}
                        className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                          managementMode === 'purchase'
                            ? 'bg-white text-blue-600 shadow-sm'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        Add Seats
                      </button>
                      <button
                        onClick={() => {
                          setManagementMode('manage');
                          setSeatQuantities({
                            advanced: currentSeatCounts.advanced,
                            limited: currentSeatCounts.limited
                          });
                        }}
                        className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                          managementMode === 'manage'
                            ? 'bg-white text-blue-600 shadow-sm'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        Manage Counts
                      </button>
                    </div>
                  </div>
                </div>
                
                <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                  <div className="text-sm text-blue-800">
                    {managementMode === 'purchase' ? (
                      <>
                        <strong>Add Seats:</strong> Purchase additional seats for your organization
                      </>
                    ) : (
                      <>
                        <strong>Manage Counts:</strong> Adjust your seat counts (assigned seats: {currentSeatCounts.assignedAdvanced} Advanced, {currentSeatCounts.assignedLimited} Limited)
                      </>
                    )}
                  </div>
                </div>
                
                <div className="space-y-4">
                  {/* Advanced Seats */}
                  <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <Crown className="w-5 h-5 text-blue-600" />
                        <span className="font-medium text-gray-900">Advanced Seats</span>
                        <span className="text-sm text-gray-500">$29/month each</span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">Full access to AI modules and ZipTasks</p>
                    </div>
                    <div className="flex items-center space-x-3">
                      <button
                        onClick={() => handleQuantityChange('advanced', -1)}
                        disabled={seatQuantities.advanced === 0}
                        className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50 disabled:opacity-50"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-8 text-center font-medium">{seatQuantities.advanced}</span>
                      <button
                        onClick={() => handleQuantityChange('advanced', 1)}
                        className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Limited Seats */}
                  <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <User className="w-5 h-5 text-green-600" />
                        <span className="font-medium text-gray-900">Limited Seats</span>
                        <span className="text-sm text-gray-500">$14.99/month each</span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">Access to ZipTasks only</p>
                    </div>
                    <div className="flex items-center space-x-3">
                      <button
                        onClick={() => handleQuantityChange('limited', -1)}
                        disabled={seatQuantities.limited === 0}
                        className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50 disabled:opacity-50"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-8 text-center font-medium">{seatQuantities.limited}</span>
                      <button
                        onClick={() => handleQuantityChange('limited', 1)}
                        className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Promo Code */}
                <div className="mt-4">
                  {!showPromoInput ? (
                    <button
                      onClick={() => setShowPromoInput(true)}
                      className="text-sm text-blue-600 hover:text-blue-700"
                    >
                      + Add promo code
                    </button>
                  ) : (
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        placeholder="Enter promo code"
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value)}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm"
                      />
                      <button
                        onClick={() => setShowPromoInput(false)}
                        className="px-3 py-2 text-sm text-gray-600 hover:text-gray-700"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>

                {/* Pricing Summary */}
                {(managementMode === 'purchase' ? (seatQuantities.advanced > 0 || seatQuantities.limited > 0) : 
                  (seatQuantities.advanced !== currentSeatCounts.advanced || seatQuantities.limited !== currentSeatCounts.limited)) && (
                  <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                    <div className="space-y-2 text-sm">
                      {managementMode === 'purchase' ? (
                        <>
                          {seatQuantities.advanced > 0 && (
                            <div className="flex justify-between">
                              <span>{seatQuantities.advanced} × Advanced Seats</span>
                              <span>${pricing.advancedTotal.toFixed(2)}</span>
                            </div>
                          )}
                          {seatQuantities.limited > 0 && (
                            <div className="flex justify-between">
                              <span>{seatQuantities.limited} × Limited Seats</span>
                              <span>${pricing.limitedTotal.toFixed(2)}</span>
                            </div>
                          )}
                        </>
                      ) : (
                        <>
                          <div className="text-xs font-medium text-gray-700 mb-2">SEAT CHANGES:</div>
                          {(pricing.advancedDiff || 0) !== 0 && (
                            <div className="flex justify-between">
                              <span>Advanced Seats: {currentSeatCounts.advanced} → {seatQuantities.advanced}</span>
                              <span className={(pricing.advancedDiff || 0) > 0 ? 'text-red-600' : 'text-green-600'}>
                                {(pricing.advancedDiff || 0) > 0 ? '+' : ''}{pricing.advancedDiff || 0}
                              </span>
                            </div>
                          )}
                          {(pricing.limitedDiff || 0) !== 0 && (
                            <div className="flex justify-between">
                              <span>Limited Seats: {currentSeatCounts.limited} → {seatQuantities.limited}</span>
                              <span className={(pricing.limitedDiff || 0) > 0 ? 'text-red-600' : 'text-green-600'}>
                                {(pricing.limitedDiff || 0) > 0 ? '+' : ''}{pricing.limitedDiff || 0}
                              </span>
                            </div>
                          )}
                          {pricing.total > 0 && (
                            <>
                              <div className="text-xs font-medium text-gray-700 mt-3 mb-1">ADDITIONAL COSTS:</div>
                              {pricing.advancedTotal > 0 && (
                                <div className="flex justify-between">
                                  <span>+{Math.max(0, pricing.advancedDiff || 0)} Advanced Seats</span>
                                  <span>${pricing.advancedTotal.toFixed(2)}</span>
                                </div>
                              )}
                              {pricing.limitedTotal > 0 && (
                                <div className="flex justify-between">
                                  <span>+{Math.max(0, pricing.limitedDiff || 0)} Limited Seats</span>
                                  <span>${pricing.limitedTotal.toFixed(2)}</span>
                                </div>
                              )}
                            </>
                          )}
                        </>
                      )}
                      
                      {pricing.discount > 0 && (
                        <div className="flex justify-between text-green-600">
                          <span>Promo Discount (50% off)</span>
                          <span>-${pricing.discount.toFixed(2)}</span>
                        </div>
                      )}
                      
                      {pricing.total > 0 && (
                        <div className="border-t border-gray-300 pt-2 flex justify-between font-medium">
                          <span>Total Cost</span>
                          <span>${pricing.total.toFixed(2)}</span>
                        </div>
                      )}
                      
                      {pricing.total === 0 && managementMode === 'manage' && (
                        <div className="text-green-600 font-medium text-center">
                          ✅ No additional charges (only removing seats)
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => handleSeatPurchase(currentOrgSubscription.id)}
                      disabled={purchasing || (managementMode === 'purchase' ? 
                        (seatQuantities.advanced === 0 && seatQuantities.limited === 0) :
                        (seatQuantities.advanced === currentSeatCounts.advanced && seatQuantities.limited === currentSeatCounts.limited)
                      )}
                      className="w-full mt-4 bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                    >
                      {purchasing ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                          <span>Processing...</span>
                        </>
                      ) : (
                        <>
                          <CreditCard className="w-4 h-4" />
                          <span>
                            {managementMode === 'purchase' ? (
                              `Purchase ${seatQuantities.advanced + seatQuantities.limited} Seat${(seatQuantities.advanced + seatQuantities.limited) > 1 ? 's' : ''}` +
                              (seatQuantities.advanced > 0 && seatQuantities.limited > 0 ? ' (Mixed Types)' : 
                                seatQuantities.advanced > 0 ? ' (Advanced)' : ' (Limited)')
                            ) : (
                              pricing.total > 0 ? 'Update Seat Counts & Pay' : 'Update Seat Counts'
                            )}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Subscription Plans (for users without active subscriptions) */}
      {!hasActiveSubscription && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Individual Plan */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <User className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900">Individual Plan</h3>
              <div className="mt-2">
                <span className="text-3xl font-bold text-gray-900">$29</span>
                <span className="text-gray-500">/month</span>
              </div>
              <p className="text-sm text-gray-600 mt-2">Perfect for individual users</p>
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex items-center space-x-3">
                <Check className="w-5 h-5 text-green-500" />
                <span className="text-sm text-gray-600">Full access to AI modules</span>
              </div>
              <div className="flex items-center space-x-3">
                <Check className="w-5 h-5 text-green-500" />
                <span className="text-sm text-gray-600">Complete ZipTasks access</span>
              </div>
              <div className="flex items-center space-x-3">
                <Check className="w-5 h-5 text-green-500" />
                <span className="text-sm text-gray-600">Priority support</span>
              </div>
            </div>

            <div className="space-y-3">
              {!showPromoInput ? (
                <button
                  onClick={() => setShowPromoInput(true)}
                  className="w-full text-sm text-blue-600 hover:text-blue-700 text-center"
                >
                  Have a promo code? (50% off available)
                </button>
              ) : (
                <div className="space-y-2">
                  <input
                    type="text"
                    placeholder="Enter promo code (try: SAVE50)"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  />
                  {promoCode.toLowerCase() === 'save50' && (
                    <div className="text-sm text-green-600 text-center">
                      🎉 50% discount applied! First month only $14.50
                    </div>
                  )}
                </div>
              )}
              
              <button
                onClick={handleIndividualCheckout}
                disabled={purchasing}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
              >
                {purchasing ? 'Processing...' : 'Start Individual Plan'}
              </button>
            </div>
          </div>

          {/* Organization Plan */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Building2 className="w-6 h-6 text-purple-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900">Organization Plan</h3>
              <div className="mt-2">
                <span className="text-3xl font-bold text-gray-900">$29</span>
                <span className="text-gray-500">/month</span>
              </div>
              <p className="text-sm text-gray-600 mt-2">For teams and organizations</p>
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex items-center space-x-3">
                <Check className="w-5 h-5 text-green-500" />
                <span className="text-sm text-gray-600">Owner gets full access</span>
              </div>
              <div className="flex items-center space-x-3">
                <Check className="w-5 h-5 text-green-500" />
                <span className="text-sm text-gray-600">Purchase additional seats</span>
              </div>
              <div className="flex items-center space-x-3">
                <Check className="w-5 h-5 text-green-500" />
                <span className="text-sm text-gray-600">Advanced: $29/seat (AI + ZipTasks)</span>
              </div>
              <div className="flex items-center space-x-3">
                <Check className="w-5 h-5 text-green-500" />
                <span className="text-sm text-gray-600">Limited: $14.99/seat (ZipTasks only)</span>
              </div>
              <div className="flex items-center space-x-3">
                <Check className="w-5 h-5 text-green-500" />
                <span className="text-sm text-gray-600">Team management tools</span>
              </div>
            </div>

            <button
              onClick={handleOrganizationCheckout}
              disabled={purchasing}
              className="w-full bg-purple-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-purple-700 disabled:opacity-50"
            >
              {purchasing ? 'Processing...' : 'Start Organization Plan'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Subscription;