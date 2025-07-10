import React, { useState, useEffect } from 'react';
import { useGetCallback, usePostCallback, usePutCallback, useDeleteCallback } from '../hooks/useHttp';
import {
  Package,
  Plus,
  Edit2,
  Eye,
  EyeOff,
  Search,
  Filter,
  X,
  Save,
  Trash2,
  Upload,
  Download,
  Settings,
  BarChart3,
  Archive,
  CheckSquare,
  Square,
  MoreVertical,
  ExternalLink,
  Copy,
  AlertTriangle
} from 'lucide-react';

interface StripeProduct {
  id: string;
  name: string;
  description: string;
  active: boolean;
  created: number;
  updated: number;
  images?: string[];
  metadata?: Record<string, string>;
  url?: string;
  statement_descriptor?: string;
  unit_label?: string;
  package_dimensions?: {
    height: number;
    length: number;
    weight: number;
    width: number;
  };
  prices?: StripePrice[];
  livemode?: boolean;
  tax_code?: string;
}

interface StripePrice {
  id: string;
  active: boolean;
  currency: string;
  nickname?: string;
  product: string;
  recurring?: {
    interval: string;
    interval_count: number;
  };
  type: string;
  unit_amount?: number;
  created: number;
}

interface ProductFormData {
  name: string;
  description: string;
  active: boolean;
  images: string[];
  metadata: Record<string, string>;
  url: string;
  statement_descriptor: string;
  unit_label: string;
  tax_code: string;
}

// Product Modal Component
const ProductModal = ({ 
  isOpen, 
  onClose, 
  title, 
  formData, 
  setFormData,
  selectedProduct,
  handleSubmit,
  isCreating,
  isUpdating
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  title: string;
  formData: ProductFormData;
  setFormData: React.Dispatch<React.SetStateAction<ProductFormData>>;
  selectedProduct: StripeProduct | null;
  handleSubmit: (e: React.FormEvent) => void;
  isCreating: boolean;
  isUpdating: boolean;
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
                Product Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={3}
              />
            </div>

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
              {selectedProduct ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const StripeProducts: React.FC = () => {
  const [products, setProducts] = useState<StripeProduct[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<StripeProduct[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showActiveOnly, setShowActiveOnly] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<StripeProduct | null>(null);
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [formData, setFormData] = useState<ProductFormData>({
    name: '',
    description: '',
    active: true,
    images: [],
    metadata: {},
    url: '',
    statement_descriptor: '',
    unit_label: '',
    tax_code: ''
  });

  const [isLoading, fetchProducts] = useGetCallback('/billing/admin/products', {
    errorMessage: 'Failed to fetch Stripe products'
  });

  const [isCreating, createProduct] = usePostCallback('/billing/admin/products', {
    successMessage: 'Product created successfully',
    errorMessage: 'Failed to create product'
  });

  const [isUpdating, updateProduct] = usePutCallback(
    selectedProduct ? `/billing/admin/products/${selectedProduct.id}` : '/billing/admin/products',
    {
      successMessage: 'Product updated successfully',
      errorMessage: 'Failed to update product'
    }
  );

  const [isDeleting, deleteProduct] = useDeleteCallback(
    selectedProduct ? `/billing/admin/products/${selectedProduct.id}` : '/billing/admin/products',
    {
      successMessage: 'Product deleted successfully',
      errorMessage: 'Failed to delete product'
    }
  );

  const [isBulkUpdating, bulkUpdateProducts] = usePutCallback('/billing/admin/products', {
    successMessage: 'Products updated successfully',
    errorMessage: 'Failed to update products'
  });

  useEffect(() => {
    fetchProducts().then(res => {
      // Handle the new API response structure
      const productsData = res.data?.data || res.data || [];
      setProducts(productsData);
      setFilteredProducts(productsData);
    })
  }, []);

  const [shouldRefresh, setShouldRefresh] = useState(false);

  useEffect(() => {
    if (shouldRefresh) {
      fetchProducts().then(res => {
        // Handle the new API response structure
        const productsData = res.data?.data || res.data || [];
        setProducts(productsData);
        setFilteredProducts(productsData);
      })
      setShowCreateModal(false);
      setShowEditModal(false);
      resetForm();
      setShouldRefresh(false);
    }
  }, [shouldRefresh]);

  useEffect(() => {
    let filtered = products;

    if (searchTerm) {
      filtered = filtered.filter(product =>
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (showActiveOnly) {
      filtered = filtered.filter(product => product.active);
    }

    setFilteredProducts(filtered);
  }, [products, searchTerm, showActiveOnly]);

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      active: true,
      images: [],
      metadata: {},
      url: '',
      statement_descriptor: '',
      unit_label: '',
      tax_code: ''
    });
    setSelectedProduct(null);
  };

  const handleCreate = () => {
    setShowCreateModal(true);
    resetForm();
  };

  const handleEdit = (product: StripeProduct) => {
    setSelectedProduct(product);
    setFormData({
      name: product.name,
      description: product.description || '',
      active: product.active,
      images: product.images || [],
      metadata: product.metadata || {},
      url: product.url || '',
      statement_descriptor: product.statement_descriptor || '',
      unit_label: product.unit_label || '',
      tax_code: product.tax_code || ''
    });
    setShowEditModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (selectedProduct) {
        await updateProduct(formData);
      } else {
        await createProduct(formData);
      }
      setShouldRefresh(true);
    } catch (error) {
      // Error is already handled by the hooks
    }
  };

  const handleDelete = async () => {
    if (!selectedProduct) return;

    try {
      await deleteProduct();
      setShouldRefresh(true);
      setShowDeleteModal(false);
    } catch (error) {
      // Error is already handled by the hooks
    }
  };

  const handleBulkUpdate = async (updates: Partial<ProductFormData>) => {
    if (selectedProducts.length === 0) return;

    try {
      const productsToUpdate = selectedProducts.map(id => ({
        id,
        ...updates
      }));

      await bulkUpdateProducts({ products: productsToUpdate });
      setShouldRefresh(true);
      setSelectedProducts([]);
      setShowBulkActions(false);
    } catch (error) {
      // Error is already handled by the hooks
    }
  };

  const handleSelectProduct = (productId: string) => {
    setSelectedProducts((prev: string[]) => 
      prev.includes(productId) 
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const handleSelectAll = () => {
    if (selectedProducts.length === filteredProducts.length) {
      setSelectedProducts([]);
    } else {
      setSelectedProducts(filteredProducts.map((p: StripeProduct) => p.id));
    }
  };

  const getPricesSummary = (product: StripeProduct) => {
    if (!product.prices || product.prices.length === 0) return 'No prices';
    
    const activePrices = product.prices.filter(p => p.active);
    const recurringPrices = activePrices.filter(p => p.recurring);
    const oneTimePrices = activePrices.filter(p => !p.recurring);
    
    const summary: string[] = [];
    if (recurringPrices.length > 0) summary.push(`${recurringPrices.length} recurring`);
    if (oneTimePrices.length > 0) summary.push(`${oneTimePrices.length} one-time`);
    
    return summary.join(', ') || 'No active prices';
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };



  return (
    <div className="space-y-6">
      <div className={`transition-all duration-300 ${(showCreateModal || showEditModal) ? 'opacity-30 pointer-events-none' : 'opacity-100'}`}>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Stripe Products</h1>
            <p className="text-gray-600 mt-1">Manage your Stripe products</p>
          </div>
          <button
            onClick={handleCreate}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 flex items-center"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Product
          </button>
        </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Search products..."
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

      {/* Products Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Product
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Created
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Updated
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                    No products found
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <Package className="h-5 w-5 text-gray-400 mr-3" />
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {product.name}
                          </div>
                          <div className="text-sm text-gray-500 truncate max-w-xs">
                            {product.description}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${product.active
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                        }`}>
                        {product.active ? (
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
                      {formatDate(product.created)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {formatDate(product.updated)}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium">
                      <button
                        onClick={() => handleEdit(product)}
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
      <ProductModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create New Product"
        formData={formData}
        setFormData={setFormData}
        selectedProduct={selectedProduct}
        handleSubmit={handleSubmit}
        isCreating={isCreating}
        isUpdating={isUpdating}
      />
      <ProductModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Product"
        formData={formData}
        setFormData={setFormData}
        selectedProduct={selectedProduct}
        handleSubmit={handleSubmit}
        isCreating={isCreating}
        isUpdating={isUpdating}
      />
    </div>
  );
};

export default StripeProducts; 