import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  X,
  Plus,
  Trash2,
  Edit3,
  Check,
  AlertCircle,
  Shield,
  Calendar,
  DollarSign,
  Settings,
  ArrowLeft
} from 'lucide-react';
import { stripeService } from '../../lib/api/services/stripe.service';
import AddPaymentMethodModal from './AddPaymentMethodModal';

interface BillingManagementProps {
  onClose: () => void;
}

interface PaymentMethod {
  id: string;
  type: string;
  card?: {
    brand: string;
    last4: string;
    exp_month: number;
    exp_year: number;
  };
  isDefault: boolean;
}

interface SubscriptionInfo {
  id: string;
  type: 'individual' | 'organization' | 'seat';
  status: string;
  priceId: string;
  amount: number;
  currency: string;
  interval: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  seatType?: string;
  quantity?: number;
  organizationSubscriptionId?: string;
  organizationName?: string;
  canEdit?: boolean;
}

const BillingManagement: React.FC<BillingManagementProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<'payment-methods' | 'subscriptions'>('payment-methods');
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showAddPaymentMethod, setShowAddPaymentMethod] = useState(false);
  const [setupIntent, setSetupIntent] = useState<any>(null);
  const [editingQuantity, setEditingQuantity] = useState<string | null>(null);
  const [newQuantities, setNewQuantities] = useState<Record<string, number>>({});

  useEffect(() => {
    loadBillingData();
  }, []);

  const loadBillingData = async () => {
    try {
      setLoading(true);
      const [paymentMethodsData, subscriptionsData] = await Promise.all([
        stripeService.getPaymentMethods(),
        stripeService.getBillingSubscriptions()
      ]);

      setPaymentMethods(paymentMethodsData);
      setSubscriptions(subscriptionsData);
    } catch (error) {
      console.error('Error loading billing data:', error);
      setError('Failed to load billing information');
    } finally {
      setLoading(false);
    }
  };

  const handleSetDefaultPaymentMethod = async (paymentMethodId: string) => {
    try {
      setProcessing(paymentMethodId);
      await stripeService.setDefaultPaymentMethod(paymentMethodId);

      // Update local state
      setPaymentMethods(prev =>
        prev.map(pm => ({
          ...pm,
          isDefault: pm.id === paymentMethodId
        }))
      );

      setError(null);
    } catch (error) {
      console.error('Error setting default payment method:', error);
      setError('Failed to set default payment method');
    } finally {
      setProcessing(null);
    }
  };

  const handleDeletePaymentMethod = async (paymentMethodId: string) => {
    if (!confirm('Are you sure you want to delete this payment method?')) return;

    try {
      setProcessing(paymentMethodId);
      await stripeService.deletePaymentMethod(paymentMethodId);

      // Update local state
      setPaymentMethods(prev => prev.filter(pm => pm.id !== paymentMethodId));
      setError(null);
    } catch (error) {
      console.error('Error deleting payment method:', error);
      setError('Failed to delete payment method');
    } finally {
      setProcessing(null);
    }
  };

  const handleAddPaymentMethod = async () => {
    try {
      setProcessing('add-payment-method');
      const { setupIntent } = await stripeService.createSetupIntent();
      setSetupIntent(setupIntent);
      setShowAddPaymentMethod(true);
      setError(null);
    } catch (error) {
      console.error('Error creating setup intent:', error);
      setError('Failed to create setup intent');
    } finally {
      setProcessing(null);
    }
  };

  const handleAddPaymentMethodSuccess = async () => {
    setShowAddPaymentMethod(false);
    setSetupIntent(null);
    // Reload payment methods
    await loadBillingData();
  };

  const handleCancelSubscription = async (subscriptionId: string) => {
    if (!confirm('Are you sure you want to cancel this subscription? It will remain active until the end of the current billing period.')) return;

    try {
      setProcessing(subscriptionId);
      await stripeService.cancelSubscription({ subscriptionId });

      // Update local state
      setSubscriptions(prev =>
        prev.map(sub =>
          sub.id === subscriptionId
            ? { ...sub, cancelAtPeriodEnd: true }
            : sub
        )
      );

      setError(null);
    } catch (error) {
      console.error('Error canceling subscription:', error);
      setError('Failed to cancel subscription');
    } finally {
      setProcessing(null);
    }
  };

  const handleReactivateSubscription = async (subscriptionId: string) => {
    try {
      setProcessing(subscriptionId);
      await stripeService.reactivateSubscription({ subscriptionId });

      setSubscriptions(prev =>
        prev.map(sub =>
          sub.id === subscriptionId
            ? { ...sub, cancelAtPeriodEnd: false }
            : sub
        )
      );

      setError(null);
    } catch (error) {
      console.error('Error reactivating subscription:', error);
      setError('Failed to reactivate subscription');
    } finally {
      setProcessing(null);
    }
  };

  const handleEditQuantity = (subscriptionId: string, currentQuantity: number) => {
    setEditingQuantity(subscriptionId);
    setNewQuantities(prev => ({ ...prev, [subscriptionId]: currentQuantity }));
  };

  const handleCancelEdit = (subscriptionId: string) => {
    setEditingQuantity(null);
    setNewQuantities(prev => {
      const updated = { ...prev };
      delete updated[subscriptionId];
      return updated;
    });
  };

  const handleUpdateQuantity = async (subscription: SubscriptionInfo) => {
    if (!subscription.organizationSubscriptionId || !subscription.seatType) return;

    const newQuantity = newQuantities[subscription.id];
    const currentQuantity = subscription.quantity || 0;

    if (newQuantity === currentQuantity) {
      handleCancelEdit(subscription.id);
      return;
    }

    try {
      setProcessing(subscription.id);

      if (newQuantity > currentQuantity) {
        // Add more seats
        const additionalSeats = newQuantity - currentQuantity;
        await stripeService.purchaseMultipleSeats(
          subscription.organizationSubscriptionId,
          subscription.seatType === 'ADVANCED' ? additionalSeats : 0,
          subscription.seatType === 'LIMITED' ? additionalSeats : 0,
          undefined,
          window.location.href,
          window.location.href
        );
      } else {
        // This would require a different API to reduce seats
        // For now, we'll show an error
        setError('Reducing seat quantities is not yet supported. Please contact support.');
        handleCancelEdit(subscription.id);
        return;
      }

      // Reload data after successful update
      await loadBillingData();
      handleCancelEdit(subscription.id);
      setError(null);
    } catch (error) {
      console.error('Error updating quantity:', error);
      setError('Failed to update seat quantity');
    } finally {
      setProcessing(null);
    }
  };

  const formatAmount = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(amount / 100);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-auto">
          <div className="p-6">
            <div className="animate-pulse space-y-4">
              <div className="h-6 bg-gray-200 rounded w-1/4"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Add Payment Method Modal */}
      {showAddPaymentMethod && setupIntent && (
        <AddPaymentMethodModal
          onClose={() => {
            setShowAddPaymentMethod(false);
            setSetupIntent(null);
          }}
          onSuccess={handleAddPaymentMethodSuccess}
          setupIntent={setupIntent}
        />
      )}

      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-auto">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                  <Settings className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">Billing Management</h2>
                  <p className="text-blue-100 text-sm">Manage your payment methods and subscriptions</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center hover:bg-white/30 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="m-6 mb-0 bg-red-50 border-l-4 border-red-500 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <h3 className="text-sm font-medium text-red-800">Error</h3>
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

          {/* Tab Navigation */}
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6">
              <button
                onClick={() => setActiveTab('payment-methods')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'payment-methods'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
              >
                Payment Methods
              </button>
              <button
                onClick={() => setActiveTab('subscriptions')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'subscriptions'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
              >
                Subscriptions
              </button>
            </nav>
          </div>

          {/* Content */}
          <div className="p-6">
            {activeTab === 'payment-methods' && (
              <div className="space-y-6">
                {/* Add Payment Method Button */}
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-medium text-gray-900">Payment Methods</h3>
                  <button
                    onClick={handleAddPaymentMethod}
                    disabled={processing === 'add-payment-method'}
                    className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                  >
                    {processing === 'add-payment-method' ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                        <span>Setting up...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>Add Payment Method</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Payment Methods List */}
                {paymentMethods.length === 0 ? (
                  <div className="text-center py-12">
                    <CreditCard className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No payment methods</h3>
                    <p className="text-gray-500">Add a payment method to manage your subscriptions</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {paymentMethods.map((method) => (
                      <div
                        key={method.id}
                        className={`border rounded-lg p-4 ${method.isDefault ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                          }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                              <CreditCard className="w-5 h-5 text-gray-600" />
                            </div>
                            <div>
                              <div className="flex items-center space-x-2">
                                <span className="font-medium text-gray-900">
                                  {method.card?.brand.toUpperCase()} •••• {method.card?.last4}
                                </span>
                                {method.isDefault && (
                                  <span className="flex items-center space-x-1 px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                                    <Check className="w-3 h-3" />
                                    <span>Default</span>
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-gray-500">
                                Expires {method.card?.exp_month}/{method.card?.exp_year}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            {!method.isDefault && (
                              <button
                                onClick={() => handleSetDefaultPaymentMethod(method.id)}
                                disabled={processing === method.id}
                                className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50 transition-colors disabled:opacity-50"
                              >
                                {processing === method.id ? 'Setting...' : 'Set as Default'}
                              </button>
                            )}
                            <button
                              onClick={() => handleDeletePaymentMethod(method.id)}
                              disabled={processing === method.id || method.isDefault}
                              className="p-1 text-red-600 hover:bg-red-50 rounded disabled:opacity-50"
                              title={method.isDefault ? 'Cannot delete default payment method' : 'Delete payment method'}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'subscriptions' && (
              <div className="space-y-6">
                <h3 className="text-lg font-medium text-gray-900">Active Subscriptions</h3>

                {subscriptions.length === 0 ? (
                  <div className="text-center py-12">
                    <DollarSign className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No active subscriptions</h3>
                    <p className="text-gray-500">You don't have any active subscriptions</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {subscriptions.map((subscription) => (
                      <div
                        key={subscription.id}
                        className={`border rounded-lg p-4 ${subscription.cancelAtPeriodEnd
                            ? 'border-orange-200 bg-orange-50'
                            : 'border-gray-200'
                          }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${subscription.type === 'individual' ? 'bg-blue-100' :
                                subscription.type === 'organization' ? 'bg-purple-100' :
                                  'bg-green-100'
                              }`}>
                              {subscription.type === 'individual' && <Shield className="w-5 h-5 text-blue-600" />}
                              {subscription.type === 'organization' && <Settings className="w-5 h-5 text-purple-600" />}
                              {subscription.type === 'seat' && <CreditCard className="w-5 h-5 text-green-600" />}
                            </div>
                            <div>
                              <div className="flex items-center space-x-2">
                                <span className="font-medium text-gray-900">
                                  {subscription.type === 'individual' && 'Individual Plan'}
                                  {subscription.type === 'organization' && 'Organization Plan'}
                                  {subscription.type === 'seat' && (
                                    <>
                                      {subscription.seatType} Seats
                                      {subscription.organizationName && ` - ${subscription.organizationName}`}
                                    </>
                                  )}
                                </span>
                                <span className={`px-2 py-1 rounded text-xs font-medium ${subscription.status === 'active'
                                    ? 'bg-green-100 text-green-700'
                                    : 'bg-gray-100 text-gray-700'
                                  }`}>
                                  {subscription.status}
                                </span>
                                {subscription.cancelAtPeriodEnd && (
                                  <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded text-xs font-medium">
                                    Canceling
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-gray-500">
                                {formatAmount(subscription.amount, subscription.currency)} per {subscription.interval}
                                {subscription.type === 'seat' && subscription.quantity && ` × ${subscription.quantity} = ${formatAmount((subscription.amount * subscription.quantity), subscription.currency)}`}
                              </p>
                              {subscription.type === 'seat' && subscription.canEdit && (
                                <div className="flex items-center space-x-2 mt-1">
                                  <span className="text-sm text-gray-500">Quantity:</span>
                                  {editingQuantity === subscription.id ? (
                                    <div className="flex items-center space-x-2">
                                      <input
                                        type="number"
                                        min="1"
                                        max="100"
                                        value={newQuantities[subscription.id] || subscription.quantity || 1}
                                        onChange={(e) => setNewQuantities(prev => ({
                                          ...prev,
                                          [subscription.id]: parseInt(e.target.value) || 1
                                        }))}
                                        className="w-16 px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                      />
                                      <button
                                        onClick={() => handleUpdateQuantity(subscription)}
                                        disabled={processing === subscription.id}
                                        className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                                      >
                                        {processing === subscription.id ? '...' : 'Save'}
                                      </button>
                                      <button
                                        onClick={() => handleCancelEdit(subscription.id)}
                                        className="px-2 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="flex items-center space-x-2">
                                      <span className="text-sm font-medium text-gray-900">{subscription.quantity}</span>
                                      <button
                                        onClick={() => handleEditQuantity(subscription.id, subscription.quantity || 1)}
                                        className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                                        title="Edit quantity"
                                      >
                                        <Edit3 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                              <p className="text-sm text-gray-500">
                                {subscription.cancelAtPeriodEnd ? 'Ends' : 'Renews'} on {formatDate(subscription.currentPeriodEnd)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            {subscription.type === 'seat' && subscription.canEdit ? (
                              <div className="text-sm text-gray-500 italic">
                                Use quantity editor to modify seats
                              </div>
                            ) : (
                              <>
                                {subscription.cancelAtPeriodEnd ? (
                                  <button
                                    onClick={() => handleReactivateSubscription(subscription.id)}
                                    disabled={processing === subscription.id}
                                    className="px-3 py-1 text-sm bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors disabled:opacity-50"
                                  >
                                    {processing === subscription.id ? 'Reactivating...' : 'Reactivate'}
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => handleCancelSubscription(subscription.id)}
                                    disabled={processing === subscription.id}
                                    className="px-3 py-1 text-sm border border-red-300 text-red-600 rounded-md hover:bg-red-50 transition-colors disabled:opacity-50"
                                  >
                                    {processing === subscription.id ? 'Canceling...' : 'Cancel'}
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default BillingManagement; 