import React, { useState, useEffect } from 'react';
import { useGetCallback, usePostCallback, usePutCallback } from '../hooks/useHttp';
import { 
  Tag, 
  Plus, 
  Edit2, 
  Eye, 
  EyeOff, 
  Search,
  Filter,
  X,
  Save,
  Percent,
  DollarSign,
  Calendar,
  Users,
  Copy,
  Check
} from 'lucide-react';

interface StripeCoupon {
  id: string;
  name: string;
  percent_off: number | null;
  amount_off: number | null;
  currency: string | null;
  duration: string;
  duration_in_months: number | null;
  max_redemptions: number | null;
  times_redeemed: number;
  valid: boolean;
  created: number;
  promo_codes_count?: number;
  total_redemptions?: number;
  active_promo_codes?: number;
}

interface StripePromoCode {
  id: string;
  code: string;
  coupon: StripeCoupon | string;
  coupon_details?: StripeCoupon;
  active: boolean;
  created: number;
  expires_at: number | null;
  max_redemptions: number | null;
  times_redeemed: number;
  restrictions: {
    first_time_transaction: boolean;
    minimum_amount: number | null;
    minimum_amount_currency: string | null;
  } | null;
}

interface PromoCodeFormData {
  coupon: string;
  code: string;
  active: boolean;
  expires_at: string;
  max_redemptions: string;
  restrictions: {
    first_time_transaction: boolean;
    minimum_amount: string;
    minimum_amount_currency: string;
  };
}

interface CouponFormData {
  id: string;
  name: string;
  percent_off: string;
  amount_off: string;
  currency: string;
  duration: string;
  duration_in_months: string;
  max_redemptions: string;
  redeem_by: string;
}

// Modal Components
const PromoCodeModal = ({ 
  isOpen, 
  onClose, 
  title, 
  formData, 
  setFormData, 
  coupons, 
  selectedPromoCode,
  handleSubmit,
  isCreating,
  isUpdating
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  title: string;
  formData: PromoCodeFormData;
  setFormData: React.Dispatch<React.SetStateAction<PromoCodeFormData>>;
  coupons: StripeCoupon[];
  selectedPromoCode: StripePromoCode | null;
  handleSubmit: (e: React.FormEvent) => void;
  isCreating: boolean;
  isUpdating: boolean;
}) => {
  if (!isOpen) return null;

  const formatDiscount = (coupon: StripeCoupon) => {
    if (coupon.percent_off) {
      return `${coupon.percent_off}% OFF`;
    }
    if (coupon.amount_off && coupon.currency) {
      return `${(coupon.amount_off / 100).toFixed(2)} ${coupon.currency.toUpperCase()} OFF`;
    }
    return 'Unknown discount';
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center p-4 z-50">
      <div className="relative top-20 mx-auto p-5 w-full max-w-md max-h-[90vh] overflow-y-auto shadow-lg rounded-md bg-white">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Coupon
              </label>
              <select
                value={formData.coupon}
                onChange={(e) => setFormData({ ...formData, coupon: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
                disabled={!!selectedPromoCode}
              >
                <option value="">Select a coupon</option>
                {coupons.map(coupon => (
                  <option key={coupon.id} value={coupon.id}>
                    {coupon.name} - {formatDiscount(coupon)}
                  </option>
                ))}
              </select>
            </div>

            {!selectedPromoCode && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Promo Code (optional)
                </label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Leave empty for auto-generated"
                />
              </div>
            )}

            {!selectedPromoCode && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Expires At (optional)
                  </label>
                  <input
                    type="date"
                    value={formData.expires_at}
                    onChange={(e) => setFormData({ ...formData, expires_at: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Max Redemptions (optional)
                  </label>
                  <input
                    type="number"
                    value={formData.max_redemptions}
                    onChange={(e) => setFormData({ ...formData, max_redemptions: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    min="1"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Restrictions
                  </label>
                  
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.restrictions.first_time_transaction}
                      onChange={(e) => setFormData({ 
                        ...formData, 
                        restrictions: {
                          ...formData.restrictions,
                          first_time_transaction: e.target.checked
                        }
                      })}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label className="ml-2 block text-sm text-gray-700">
                      First-time transaction only
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">
                        Minimum amount
                      </label>
                      <input
                        type="number"
                        value={formData.restrictions.minimum_amount}
                        onChange={(e) => setFormData({ 
                          ...formData, 
                          restrictions: {
                            ...formData.restrictions,
                            minimum_amount: e.target.value
                          }
                        })}
                        className="w-full px-2 py-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        step="0.01"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">
                        Currency
                      </label>
                      <select
                        value={formData.restrictions.minimum_amount_currency}
                        onChange={(e) => setFormData({ 
                          ...formData, 
                          restrictions: {
                            ...formData.restrictions,
                            minimum_amount_currency: e.target.value
                          }
                        })}
                        className="w-full px-2 py-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      >
                        <option value="usd">USD</option>
                        <option value="eur">EUR</option>
                        <option value="gbp">GBP</option>
                      </select>
                    </div>
                  </div>
                </div>
              </>
            )}

            <div className="flex items-center">
              <input
                type="checkbox"
                checked={formData.active}
                onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label className="ml-2 block text-sm text-gray-700">
                Active
              </label>
            </div>
          </div>

          <div className="flex justify-end space-x-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating || isUpdating}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center"
            >
              {(isCreating || isUpdating) && (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              )}
              <Save className="h-4 w-4 mr-1" />
              {selectedPromoCode ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const CouponModal = ({ 
  isOpen, 
  onClose, 
  couponFormData, 
  setCouponFormData,
  handleCouponSubmit,
  isCreatingCoupon
}: { 
  isOpen: boolean; 
  onClose: () => void;
  couponFormData: CouponFormData;
  setCouponFormData: React.Dispatch<React.SetStateAction<CouponFormData>>;
  handleCouponSubmit: (e: React.FormEvent) => void;
  isCreatingCoupon: boolean;
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center p-4 z-50">
      <div className="relative top-20 mx-auto p-5 w-full max-w-md max-h-[90vh] overflow-y-auto shadow-lg rounded-md bg-white">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Create New Coupon</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        
        <form onSubmit={handleCouponSubmit}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Coupon ID (optional)
              </label>
              <input
                type="text"
                value={couponFormData.id}
                onChange={(e) => setCouponFormData({ ...couponFormData, id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Leave empty for auto-generated"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Name
              </label>
              <input
                type="text"
                value={couponFormData.name}
                onChange={(e) => setCouponFormData({ ...couponFormData, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Discount Type
              </label>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">
                    Percent Off
                  </label>
                  <input
                    type="number"
                    value={couponFormData.percent_off}
                    onChange={(e) => setCouponFormData({ 
                      ...couponFormData, 
                      percent_off: e.target.value,
                      amount_off: '' // Clear amount_off if setting percent_off
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    min="1"
                    max="100"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">
                    Amount Off
                  </label>
                  <input
                    type="number"
                    value={couponFormData.amount_off}
                    onChange={(e) => setCouponFormData({ 
                      ...couponFormData, 
                      amount_off: e.target.value,
                      percent_off: '' // Clear percent_off if setting amount_off
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    step="0.01"
                    min="0"
                  />
                </div>
              </div>
            </div>

            {couponFormData.amount_off && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Currency
                </label>
                <select
                  value={couponFormData.currency}
                  onChange={(e) => setCouponFormData({ ...couponFormData, currency: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="usd">USD</option>
                  <option value="eur">EUR</option>
                  <option value="gbp">GBP</option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Duration
              </label>
              <select
                value={couponFormData.duration}
                onChange={(e) => setCouponFormData({ ...couponFormData, duration: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="once">Once</option>
                <option value="repeating">Repeating</option>
                <option value="forever">Forever</option>
              </select>
            </div>

            {couponFormData.duration === 'repeating' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Duration in Months
                </label>
                <input
                  type="number"
                  value={couponFormData.duration_in_months}
                  onChange={(e) => setCouponFormData({ ...couponFormData, duration_in_months: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="1"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Max Redemptions (optional)
              </label>
              <input
                type="number"
                value={couponFormData.max_redemptions}
                onChange={(e) => setCouponFormData({ ...couponFormData, max_redemptions: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                min="1"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Redeem By (optional)
              </label>
              <input
                type="date"
                value={couponFormData.redeem_by}
                onChange={(e) => setCouponFormData({ ...couponFormData, redeem_by: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreatingCoupon}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center"
            >
              {isCreatingCoupon && (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              )}
              <Save className="h-4 w-4 mr-1" />
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const StripePromoCodes: React.FC = () => {
  const [promoCodes, setPromoCodes] = useState<StripePromoCode[]>([]);
  const [coupons, setCoupons] = useState<StripeCoupon[]>([]);
  const [filteredPromoCodes, setFilteredPromoCodes] = useState<StripePromoCode[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showActiveOnly, setShowActiveOnly] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCreateCouponModal, setShowCreateCouponModal] = useState(false);
  const [selectedPromoCode, setSelectedPromoCode] = useState<StripePromoCode | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [formData, setFormData] = useState<PromoCodeFormData>({
    coupon: '',
    code: '',
    active: true,
    expires_at: '',
    max_redemptions: '',
    restrictions: {
      first_time_transaction: false,
      minimum_amount: '',
      minimum_amount_currency: 'usd'
    }
  });
  const [couponFormData, setCouponFormData] = useState<CouponFormData>({
    id: '',
    name: '',
    percent_off: '',
    amount_off: '',
    currency: 'usd',
    duration: 'once',
    duration_in_months: '',
    max_redemptions: '',
    redeem_by: ''
  });

  const [isLoading, fetchPromoCodes, promoCodesData] = useGetCallback('/billing/admin/promo-codes');
  const [isLoadingCoupons, fetchCoupons, couponsData] = useGetCallback('/billing/admin/coupons');
  const [isCreating, createPromoCode] = usePostCallback('/billing/admin/promo-codes');
  const [isUpdating, updatePromoCode] = usePutCallback('/billing/admin/promo-codes');
  const [isCreatingCoupon, createCoupon] = usePostCallback('/billing/admin/coupons');

  useEffect(() => {
    fetchPromoCodes();
    fetchCoupons();
  }, []);

  useEffect(() => {
    if (promoCodesData) {
      // Handle the new API response structure
      const promoCodesArray = (promoCodesData as any)?.data?.data || (promoCodesData as any)?.data || promoCodesData || [];
      setPromoCodes(promoCodesArray);
      setFilteredPromoCodes(promoCodesArray);
    }
  }, [promoCodesData]);

  useEffect(() => {
    if (couponsData) {
      // Handle the new API response structure
      const couponsArray = (couponsData as any)?.data?.data || (couponsData as any)?.data || couponsData || [];
      setCoupons(couponsArray);
    }
  }, [couponsData]);



  useEffect(() => {
    let filtered = promoCodes;

    if (searchTerm) {
      filtered = filtered.filter(promoCode => 
        promoCode.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (promoCode.coupon_details?.name?.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (typeof promoCode.coupon !== 'string' && promoCode.coupon.name?.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (typeof promoCode.coupon === 'string' && promoCode.coupon.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    if (showActiveOnly) {
      filtered = filtered.filter(promoCode => promoCode.active);
    }

    setFilteredPromoCodes(filtered);
  }, [promoCodes, searchTerm, showActiveOnly]);

  const resetForm = () => {
    setFormData({
      coupon: '',
      code: '',
      active: true,
      expires_at: '',
      max_redemptions: '',
      restrictions: {
        first_time_transaction: false,
        minimum_amount: '',
        minimum_amount_currency: 'usd'
      }
    });
    setSelectedPromoCode(null);
  };

  const resetCouponForm = () => {
    setCouponFormData({
      id: '',
      name: '',
      percent_off: '',
      amount_off: '',
      currency: 'usd',
      duration: 'once',
      duration_in_months: '',
      max_redemptions: '',
      redeem_by: ''
    });
  };

  const handleCreate = () => {
    setShowCreateModal(true);
    resetForm();
  };

  const handleEdit = (promoCode: StripePromoCode) => {
    setSelectedPromoCode(promoCode);
    setFormData({
      coupon: typeof promoCode.coupon === 'string' ? promoCode.coupon : promoCode.coupon.id,
      code: promoCode.code,
      active: promoCode.active,
      expires_at: promoCode.expires_at ? new Date(promoCode.expires_at * 1000).toISOString().split('T')[0] : '',
      max_redemptions: promoCode.max_redemptions?.toString() || '',
      restrictions: {
        first_time_transaction: promoCode.restrictions?.first_time_transaction || false,
        minimum_amount: promoCode.restrictions?.minimum_amount?.toString() || '',
        minimum_amount_currency: promoCode.restrictions?.minimum_amount_currency || 'usd'
      }
    });
    setShowEditModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const submitData: any = {
      coupon: formData.coupon,
      active: formData.active
    };

    if (formData.code) submitData.code = formData.code;
    if (formData.expires_at) submitData.expires_at = Math.floor(new Date(formData.expires_at).getTime() / 1000);
    if (formData.max_redemptions) submitData.max_redemptions = parseInt(formData.max_redemptions);
    
    if (formData.restrictions.first_time_transaction || formData.restrictions.minimum_amount) {
      submitData.restrictions = {
        first_time_transaction: formData.restrictions.first_time_transaction
      };
      if (formData.restrictions.minimum_amount) {
        submitData.restrictions.minimum_amount = parseInt(formData.restrictions.minimum_amount) * 100;
        submitData.restrictions.minimum_amount_currency = formData.restrictions.minimum_amount_currency;
      }
    }

    try {
      if (selectedPromoCode) {
        await updatePromoCode({ 
          id: selectedPromoCode.id,
          active: formData.active 
        });
      } else {
        await createPromoCode(submitData);
      }
      
      fetchPromoCodes();
      setShowCreateModal(false);
      setShowEditModal(false);
      resetForm();
    } catch (error) {
      console.error('Error submitting promo code form:', error);
    }
  };

  const handleCouponSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const submitData: any = {
      name: couponFormData.name,
      duration: couponFormData.duration
    };

    if (couponFormData.id) submitData.id = couponFormData.id;
    if (couponFormData.percent_off) submitData.percent_off = parseInt(couponFormData.percent_off);
    if (couponFormData.amount_off) {
      submitData.amount_off = parseInt(couponFormData.amount_off) * 100;
      submitData.currency = couponFormData.currency;
    }
    if (couponFormData.duration_in_months) submitData.duration_in_months = parseInt(couponFormData.duration_in_months);
    if (couponFormData.max_redemptions) submitData.max_redemptions = parseInt(couponFormData.max_redemptions);
    if (couponFormData.redeem_by) submitData.redeem_by = Math.floor(new Date(couponFormData.redeem_by).getTime() / 1000);

    try {
      await createCoupon(submitData);
      
      // Handle success
      fetchCoupons();
      setShowCreateCouponModal(false);
      resetCouponForm();
    } catch (error) {
      console.error('Error submitting coupon form:', error);
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatDiscount = (coupon: StripeCoupon) => {
    if (coupon.percent_off) {
      return `${coupon.percent_off}% OFF`;
    }
    if (coupon.amount_off && coupon.currency) {
      return `${(coupon.amount_off / 100).toFixed(2)} ${coupon.currency.toUpperCase()} OFF`;
    }
    return 'Unknown discount';
  };

  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="space-y-6">
      <div className={`transition-all duration-300 ${(showCreateModal || showEditModal || showCreateCouponModal) ? 'opacity-30 pointer-events-none' : 'opacity-100'}`}>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Stripe Promo Codes</h1>
            <p className="text-gray-600 mt-1">Manage your Stripe promo codes and coupons</p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={() => setShowCreateCouponModal(true)}
              className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Coupon
            </button>
            <button
              onClick={handleCreate}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Promo Code
            </button>
          </div>
        </div>

      {/* Search and Filter */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Search promo codes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center space-x-4">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={showActiveOnly}
                onChange={(e) => setShowActiveOnly(e.target.checked)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <span className="ml-2 text-sm text-gray-700">Active only</span>
            </label>
            <Filter className="h-4 w-4 text-gray-400" />
          </div>
        </div>
      </div>

      {/* Promo Codes Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Code
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Discount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Usage
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Expires
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Created
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-4 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                  </td>
                </tr>
              ) : filteredPromoCodes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-4 text-center text-gray-500">
                    No promo codes found
                  </td>
                </tr>
              ) : (
                filteredPromoCodes.map((promoCode) => (
                  <tr key={promoCode.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <Tag className="h-5 w-5 text-gray-400 mr-3" />
                        <div>
                          <div className="text-sm font-medium text-gray-900 font-mono">
                            {promoCode.code}
                          </div>
                          <div className="text-sm text-gray-500">
                            {promoCode.coupon_details?.name || (typeof promoCode.coupon === 'string' ? 'Coupon ID: ' + promoCode.coupon : promoCode.coupon.name)}
                          </div>
                        </div>
                        <button
                          onClick={() => copyToClipboard(promoCode.code)}
                          className="ml-2 text-gray-400 hover:text-gray-600"
                        >
                          {copiedCode === promoCode.code ? (
                            <Check className="h-4 w-4 text-green-500" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        {(promoCode.coupon_details?.percent_off || (typeof promoCode.coupon !== 'string' && promoCode.coupon.percent_off)) ? (
                          <Percent className="h-4 w-4 text-green-500 mr-2" />
                        ) : (
                          <DollarSign className="h-4 w-4 text-green-500 mr-2" />
                        )}
                        <span className="text-sm font-medium text-gray-900">
                          {promoCode.coupon_details ? formatDiscount(promoCode.coupon_details) : (typeof promoCode.coupon !== 'string' ? formatDiscount(promoCode.coupon) : 'Unknown discount')}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <Users className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="text-sm text-gray-900">
                          {promoCode.times_redeemed}
                          {promoCode.max_redemptions && ` / ${promoCode.max_redemptions}`}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        promoCode.active 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {promoCode.active ? (
                          <>
                            <Eye className="h-3 w-3 mr-1" />
                            Active
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3 w-3 mr-1" />
                            Inactive
                          </>
                        )}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {promoCode.expires_at ? (
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                          {formatDate(promoCode.expires_at)}
                        </div>
                      ) : (
                        <span className="text-gray-500">Never</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {formatDate(promoCode.created)}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium">
                      <button
                        onClick={() => handleEdit(promoCode)}
                        className="text-blue-600 hover:text-blue-900 inline-flex items-center"
                      >
                        <Edit2 className="h-4 w-4 mr-1" />
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      </div>

      {/* Modals */}
      <PromoCodeModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create New Promo Code"
        formData={formData}
        setFormData={setFormData}
        coupons={coupons}
        selectedPromoCode={selectedPromoCode}
        handleSubmit={handleSubmit}
        isCreating={isCreating}
        isUpdating={isUpdating}
      />
      <PromoCodeModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Promo Code"
        formData={formData}
        setFormData={setFormData}
        coupons={coupons}
        selectedPromoCode={selectedPromoCode}
        handleSubmit={handleSubmit}
        isCreating={isCreating}
        isUpdating={isUpdating}
      />
      <CouponModal
        isOpen={showCreateCouponModal}
        onClose={() => setShowCreateCouponModal(false)}
        couponFormData={couponFormData}
        setCouponFormData={setCouponFormData}
        handleCouponSubmit={handleCouponSubmit}
        isCreatingCoupon={isCreatingCoupon}
      />
    </div>
  );
};

export default StripePromoCodes; 