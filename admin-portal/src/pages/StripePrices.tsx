import React, { useState, useEffect } from 'react';
import { useGetCallback, usePostCallback, usePutCallback } from '../hooks/useHttp';
import { 
  DollarSign, 
  Plus, 
  Edit2, 
  Eye, 
  EyeOff, 
  Search,
  Filter,
  X,
  Save,
  Package,
  Repeat
} from 'lucide-react';

interface StripePrice {
  id: string;
  nickname: string;
  unit_amount: number;
  currency: string;
  active: boolean;
  created: number;
  product: string;
  recurring: {
    interval: string;
    interval_count: number;
  } | null;
  type: string;
  metadata?: Record<string, string>;
}

interface StripeProduct {
  id: string;
  name: string;
  active: boolean;
}

interface PriceFormData {
  product: string;
  nickname: string;
  unit_amount: number;
  currency: string;
  active: boolean;
  recurring?: {
    interval: string;
    interval_count: number;
  };
  type: 'one_time' | 'recurring';
}

// Price Modal Component
const PriceModal = ({ 
  isOpen, 
  onClose, 
  title, 
  formData, 
  setFormData, 
  products, 
  selectedPrice,
  handleSubmit,
  isCreating,
  isUpdating,
  formatPrice,
  getProductName
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  title: string;
  formData: PriceFormData;
  setFormData: React.Dispatch<React.SetStateAction<PriceFormData>>;
  products: StripeProduct[];
  selectedPrice: StripePrice | null;
  handleSubmit: (e: React.FormEvent) => void;
  isCreating: boolean;
  isUpdating: boolean;
  formatPrice: (amount: number, currency: string) => string;
  getProductName: (productId: string) => string;
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center p-4 z-50">
      <div className="relative top-20 mx-auto p-5 w-full max-w-md shadow-lg rounded-md bg-white">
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
                Product
              </label>
              <select
                value={formData.product}
                onChange={(e) => setFormData({ ...formData, product: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
                disabled={!!selectedPrice}
              >
                <option value="">Select a product</option>
                {products.map(product => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nickname
              </label>
              <input
                type="text"
                value={formData.nickname}
                onChange={(e) => setFormData({ ...formData, nickname: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Monthly Plan"
              />
            </div>

            {selectedPrice ? (
              <>
                {/* Read-only fields for editing */}
                <div className="bg-gray-50 p-4 rounded-lg border">
                  <h4 className="text-sm font-medium text-gray-700 mb-3">Price Information (Read-only)</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Type:</span>
                      <span className="ml-2 font-medium">
                        {selectedPrice.recurring ? 
                          `${selectedPrice.recurring.interval_count > 1 ? selectedPrice.recurring.interval_count + ' ' : ''}${selectedPrice.recurring.interval}${selectedPrice.recurring.interval_count > 1 ? 's' : ''}` 
                          : 'One-time'
                        }
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500">Amount:</span>
                      <span className="ml-2 font-medium">{formatPrice(selectedPrice.unit_amount, selectedPrice.currency)}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">Currency:</span>
                      <span className="ml-2 font-medium">{selectedPrice.currency.toUpperCase()}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">Product:</span>
                      <span className="ml-2 font-medium">{getProductName(selectedPrice.product)}</span>
                    </div>
                  </div>
                  <div className="mt-3 text-xs text-gray-500">
                    ⓘ Price amount, currency, type, and product cannot be changed after creation due to Stripe limitations.
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Price Type
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ 
                      ...formData, 
                      type: e.target.value as 'one_time' | 'recurring',
                      recurring: e.target.value === 'recurring' ? {
                        interval: 'month',
                        interval_count: 1
                      } : undefined
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="one_time">One-time</option>
                    <option value="recurring">Recurring</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Amount (cents)
                    </label>
                    <input
                      type="number"
                      value={formData.unit_amount}
                      onChange={(e) => setFormData({ ...formData, unit_amount: parseInt(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min="0"
                      required
                      placeholder="e.g., 2900 for $29.00"
                    />
                    <div className="text-xs text-gray-500 mt-1">
                      Enter amount in cents (e.g., 2900 = $29.00)
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Currency
                    </label>
                    <select
                      value={formData.currency}
                      onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="usd">USD</option>
                      <option value="eur">EUR</option>
                      <option value="gbp">GBP</option>
                    </select>
                  </div>
                </div>

                {formData.type === 'recurring' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Interval
                      </label>
                      <select
                        value={formData.recurring?.interval || 'month'}
                        onChange={(e) => setFormData({ 
                          ...formData, 
                          recurring: { 
                            ...formData.recurring!, 
                            interval: e.target.value 
                          }
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="day">Day</option>
                        <option value="week">Week</option>
                        <option value="month">Month</option>
                        <option value="year">Year</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Interval Count
                      </label>
                      <input
                        type="number"
                        value={formData.recurring?.interval_count || 1}
                        onChange={(e) => setFormData({ 
                          ...formData, 
                          recurring: { 
                            ...formData.recurring!, 
                            interval_count: parseInt(e.target.value) 
                          }
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        min="1"
                      />
                    </div>
                  </div>
                )}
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
              {selectedPrice ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const StripePrices: React.FC = () => {
  const [prices, setPrices] = useState<StripePrice[]>([]);
  const [products, setProducts] = useState<StripeProduct[]>([]);
  const [filteredPrices, setFilteredPrices] = useState<StripePrice[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showActiveOnly, setShowActiveOnly] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<string>('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedPrice, setSelectedPrice] = useState<StripePrice | null>(null);
  const [formData, setFormData] = useState<PriceFormData>({
    product: '',
    nickname: '',
    unit_amount: 0,
    currency: 'usd',
    active: true,
    type: 'one_time'
  });

  const [isLoading, fetchPrices, pricesData] = useGetCallback('/billing/admin/prices');
  const [isLoadingProducts, fetchProducts, productsData] = useGetCallback('/billing/admin/products');
  const [isCreating, createPrice] = usePostCallback('/billing/admin/prices');
  const [isUpdating, updatePrice] = usePutCallback(
    selectedPrice ? `/billing/admin/prices/${selectedPrice.id}` : '/billing/admin/prices',
    {
      successMessage: 'Price updated successfully',
      errorMessage: 'Failed to update price'
    }
  );

  useEffect(() => {
    fetchPrices();
    fetchProducts();
  }, []);

  useEffect(() => {
    if (pricesData) {
      // Handle the new API response structure
      const pricesArray = (pricesData as any)?.data?.data || (pricesData as any)?.data || pricesData || [];
      setPrices(pricesArray);
      setFilteredPrices(pricesArray);
    }
  }, [pricesData]);

  useEffect(() => {
    if (productsData) {
      // Handle the new API response structure
      const productsArray = (productsData as any)?.data?.data || (productsData as any)?.data || productsData || [];
      setProducts(productsArray);
    }
  }, [productsData]);

  useEffect(() => {
    let filtered = prices;

    if (searchTerm) {
      filtered = filtered.filter(price => 
        price.nickname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        price.id.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (showActiveOnly) {
      filtered = filtered.filter(price => price.active);
    }

    if (selectedProduct) {
      filtered = filtered.filter(price => price.product === selectedProduct);
    }

    setFilteredPrices(filtered);
  }, [prices, searchTerm, showActiveOnly, selectedProduct]);

  const resetForm = () => {
    setFormData({
      product: '',
      nickname: '',
      unit_amount: 0,
      currency: 'usd',
      active: true,
      type: 'one_time'
    });
    setSelectedPrice(null);
  };

  const handleCreate = () => {
    setShowCreateModal(true);
    resetForm();
  };

  const handleEdit = (price: StripePrice) => {
    setSelectedPrice(price);
    setFormData({
      product: price.product,
      nickname: price.nickname || '',
      unit_amount: price.unit_amount,
      currency: price.currency,
      active: price.active,
      type: price.recurring ? 'recurring' : 'one_time',
      recurring: price.recurring || undefined
    });
    setShowEditModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (selectedPrice) {
        // For updates, only send the mutable fields using the correct endpoint
        const updateData: any = {
          nickname: formData.nickname,
          active: formData.active
        };
        
        // Use the specific price update endpoint
        await updatePrice(updateData);
      } else {
        // For creation, send all fields with unit_amount as is (already in cents)
        const submitData = {
          ...formData,
          unit_amount: formData.unit_amount, // Already in cents from input
          recurring: formData.type === 'recurring' ? formData.recurring : undefined
        };
        
        await createPrice(submitData);
      }
      
      // Handle success
      fetchPrices();
      setShowCreateModal(false);
      setShowEditModal(false);
      resetForm();
    } catch (error) {
      // Error handling is done in the hooks
      console.error('Error submitting form:', error);
    }
  };

  const formatPrice = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase()
    }).format(amount / 100);
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getProductName = (productId: string) => {
    const product = products.find(p => p.id === productId);
    return product?.name || productId;
  };



  return (
    <div className="space-y-6">
      <div className={`transition-all duration-300 ${(showCreateModal || showEditModal) ? 'opacity-30 pointer-events-none' : 'opacity-100'}`}>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Stripe Prices</h1>
            <p className="text-gray-600 mt-1">Manage your Stripe pricing</p>
          </div>
          <button
            onClick={handleCreate}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 flex items-center"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Price
          </button>
        </div>

      {/* Search and Filter */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Search prices..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center space-x-4">
            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All products</option>
              {products.map(product => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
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

      {/* Prices Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Price
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Product
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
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
              ) : filteredPrices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-4 text-center text-gray-500">
                    No prices found
                  </td>
                </tr>
              ) : (
                filteredPrices.map((price) => (
                  <tr key={price.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <DollarSign className="h-5 w-5 text-gray-400 mr-3" />
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {price.nickname || 'Unnamed Price'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {price.id}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <Package className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="text-sm text-gray-900">
                          {getProductName(price.product)}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {formatPrice(price.unit_amount, price.currency)}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        price.recurring 
                          ? 'bg-blue-100 text-blue-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {price.recurring ? (
                          <>
                            <Repeat className="h-3 w-3 mr-1" />
                            {price.recurring.interval_count > 1 ? `${price.recurring.interval_count} ` : ''}
                            {price.recurring.interval}
                            {price.recurring.interval_count > 1 ? 's' : ''}
                          </>
                        ) : (
                          'One-time'
                        )}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        price.active 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {price.active ? (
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
                      {formatDate(price.created)}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium">
                      <button
                        onClick={() => handleEdit(price)}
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
      <PriceModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create New Price"
        formData={formData}
        setFormData={setFormData}
        products={products}
        selectedPrice={selectedPrice}
        handleSubmit={handleSubmit}
        isCreating={isCreating}
        isUpdating={isUpdating}
        formatPrice={formatPrice}
        getProductName={getProductName}
      />
      <PriceModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Price"
        formData={formData}
        setFormData={setFormData}
        products={products}
        selectedPrice={selectedPrice}
        handleSubmit={handleSubmit}
        isCreating={isCreating}
        isUpdating={isUpdating}
        formatPrice={formatPrice}
        getProductName={getProductName}
      />
    </div>
  );
};

export default StripePrices; 