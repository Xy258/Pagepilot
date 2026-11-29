/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { QuotaErrorBox } from '../components/QuotaErrorBox';
import { useAuth } from '../contexts/AuthContext';
import { notificationService } from '../services/notificationService';
import { Navigate } from 'react-router-dom';
import { 
  ShoppingBag, 
  Plus, 
  Package, 
  TrendingUp, 
  IndianRupee, 
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  Filter,
  CheckCircle2,
  Clock,
  Trash2,
  X,
  AlertTriangle,
  Image as ImageIcon,
  Upload,
  Link as LinkIcon,
  User,
  Mail,
  MapPin,
  CreditCard,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

function ImageCarousel({ images }: { images: string[] }) {
  const [current, setCurrent] = useState(0);

  if (!images || images.length === 0) {
    return (
      <div className="w-full h-full bg-stone-100 flex items-center justify-center text-stone-300">
        <Package size={24} />
      </div>
    );
  }

  const next = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrent((prev) => (prev + 1) % images.length);
  };

  const prev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrent((prev) => (prev - 1 + images.length) % images.length);
  };

  return (
    <div className="relative w-full h-full group overflow-hidden bg-stone-50">
      <AnimatePresence mode="wait">
        <motion.img
          key={current}
          src={images[current]}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="w-full h-full object-contain p-1 drop-shadow-sm"
          referrerPolicy="no-referrer"
        />
      </AnimatePresence>
      
      {images.length > 1 && (
        <>
          <button 
            onClick={prev}
            className="absolute left-1 top-1/2 -translate-y-1/2 p-1 bg-white/80 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white"
          >
            <ChevronLeft size={14} />
          </button>
          <button 
            onClick={next}
            className="absolute right-1 top-1/2 -translate-y-1/2 p-1 bg-white/80 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white"
          >
            <ChevronRight size={14} />
          </button>
          <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-1">
            {images.map((_, i) => (
              <div 
                key={i} 
                className={`w-1 h-1 rounded-full transition-all ${i === current ? 'bg-emerald-500 w-2' : 'bg-stone-300'}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function Ecommerce() {
  const { profile } = useAuth();
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [error, setError] = useState<any>(null);
  const [tab, setTab] = useState<'products' | 'orders'>('products');
  
  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [showFilterMenu, setShowFilterMenu] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [mediaItems, setMediaItems] = useState<any[]>([]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '',
    price: '',
    stock: '',
    category: 'Home',
    images: [] as string[],
    newImageUrl: ''
  });

  const [currentImageIndex, setCurrentImageIndex] = useState<{ [key: string]: number }>({});

  const toggleImage = (productId: string, direction: 'prev' | 'next', max: number) => {
    setCurrentImageIndex(prev => {
      const current = prev[productId] || 0;
      let next = direction === 'next' ? current + 1 : current - 1;
      if (next >= max) next = 0;
      if (next < 0) next = max - 1;
      return { ...prev, [productId]: next };
    });
  };

  const fetchMedia = async () => {
    try {
      const data = await api.media.list();
      setMediaItems(data.filter(item => item.type === 'image'));
    } catch (error) {
      console.error('Failed to fetch media:', error);
    }
  };

  useEffect(() => {
    if (showMediaPicker) fetchMedia();
  }, [showMediaPicker]);

  const [isDeleting, setIsDeleting] = useState(false);
  const [productToDelete, setProductToDelete] = useState<any | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showPurgeModal, setShowPurgeModal] = useState(false);
  const [isPurging, setIsPurging] = useState(false);

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === 'All' || p.category === filterCategory;
    const matchesStatus = filterStatus === 'All' || p.status === filterStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const filteredOrders = orders.filter(o => {
    const matchesSearch = (o.customerName || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (o._id || o.id).toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'All' || o.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const fetchProducts = async () => {
    try {
      setError(null);
      const data = await api.products.list();
      setProducts(data);
    } catch (err) {
      console.error('Failed to fetch products:', err);
      setError(err);
    }
  };

  const fetchOrders = async () => {
    try {
      setError(null);
      const data = await api.orders.list();
      setOrders(data);
    } catch (err) {
      console.error('Failed to fetch orders:', err);
      setError(err);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchOrders();
    const interval = setInterval(() => {
      fetchProducts();
      fetchOrders();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const [errorMessage, setErrorMessage] = useState<string>('');
  const addImageUrl = () => {
    if (!newProduct.newImageUrl.trim()) return;
    // Split by commas or whitespace to allow multiple URLs
    const rawUrls = newProduct.newImageUrl.split(/[,\s]+/).filter(Boolean);
    const added: string[] = [];
    for (const raw of rawUrls) {
      const url = raw.trim();
      const lower = url.toLowerCase();
      // Validate image extension
      if (!/(\.png|\.jpe?g|\.gif|\.webp|\.svg)$/i.test(lower)) {
        setErrorMessage(`Invalid image URL: ${url}`);
        continue; // skip invalid
      }
      if (!newProduct.images.includes(url) && !added.includes(url)) {
        added.push(url);
      } else {
        setErrorMessage(`Image URL already added: ${url}`);
      }
    }
    if (added.length > 0) {
      setNewProduct({
        ...newProduct,
        images: [...newProduct.images, ...added],
        newImageUrl: ''
      });
      setErrorMessage('');
    }
  };

  const removeImage = (index: number) => {
    setNewProduct({
      ...newProduct,
      images: newProduct.images.filter((_, i) => i !== index)
    });
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProduct.name || !newProduct.price || !newProduct.stock) {
      setErrorMessage('Product Name, Price, and Stock are required.');
      return;
    }
    setIsSubmitting(true);
    setErrorMessage('');
    try {
      if (editingProduct) {
        await api.products.update(editingProduct._id || editingProduct.id, {
          name: newProduct.name,
          price: parseFloat(newProduct.price) || 0,
          stock: parseInt(newProduct.stock) || 0,
          category: newProduct.category,
          images: newProduct.images
        });
      } else {
        await api.products.create({
          name: newProduct.name,
          price: parseFloat(newProduct.price) || 0,
          stock: parseInt(newProduct.stock) || 0,
          status: 'active',
          category: newProduct.category,
          images: newProduct.images
        });
      }

      if (profile) {
        notificationService.createNotification({
          userId: profile.uid || profile._id,
          title: editingProduct ? 'Product Updated' : 'Product Cataloged',
          message: `"${newProduct.name}" has been ${editingProduct ? 'refined' : 'added'} in the marketplace.`,
          type: 'success'
        });
      }

      setShowAddModal(false);
      setEditingProduct(null);
      setNewProduct({
        name: '',
        price: '',
        stock: '',
        category: 'Home',
        images: [],
        newImageUrl: ''
      });
      fetchProducts();
    } catch (error) {
      console.error('Submit product failed:', error);
      setErrorMessage('Failed to save product. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const initiateEdit = (product: any) => {
    setEditingProduct(product);
    setNewProduct({
      name: product.name,
      price: product.price.toString(),
      stock: product.stock.toString(),
      category: product.category,
      images: product.images || [],
      newImageUrl: ''
    });
    setShowAddModal(true);
  };

  const handleSimulateBuy = async (product: any) => {
    if (product.stock <= 0) return;
    try {
      const orderData = {
        customerName: profile?.displayName || 'Test Buyer',
        customerEmail: profile?.email || 'test@buyer.io',
        items: [
          {
            id: product._id || product.id,
            name: product.name,
            price: product.price,
            quantity: 1,
            images: product.images || []
          }
        ],
        total: product.price,
        status: 'pending',
        shippingAddress: '123 Sculptor Lane, Art District',
        createdAt: new Date().toISOString()
      };

      await api.orders.create(orderData);
      
      // Update stock
      await api.products.update(product._id || product.id, {
        stock: product.stock - 1
      });

      if (profile) {
        notificationService.createNotification({
          userId: profile.uid || profile._id,
          title: 'Simulation: Item Purchased',
          message: `A test order for "${product.name}" has been registered.`,
          type: 'success'
        });
      }

      fetchProducts();
      fetchOrders();
    } catch (error) {
      console.error('Simulation failed:', error);
    }
  };

  const initiateDelete = (product: any) => {
    setProductToDelete(product);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!productToDelete) return;
    setIsDeleting(true);
    try {
      await api.products.delete(productToDelete._id || productToDelete.id);
      setShowDeleteModal(false);
      setProductToDelete(null);
      fetchProducts();
    } catch (error) {
      console.error('Delete product failed:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handlePurgeAll = async () => {
    setIsPurging(true);
    try {
      if (tab === 'products') {
        await api.products.clearAll();
        fetchProducts();
      } else {
        await api.orders.clearAll();
        fetchOrders();
      }
      if (profile) {
        notificationService.createNotification({
          userId: profile.uid || profile._id,
          title: 'Sanitization Complete',
          message: `All ${tab} have been successfully purged from the laboratory records.`,
          type: 'success'
        });
      }
      setShowPurgeModal(false);
      setShowFilterMenu(false);
    } catch (err) {
      console.error('Purge failed:', err);
    } finally {
      setIsPurging(false);
    }
  };

  const handleStatusUpdate = async (productId: string, newStatus: string) => {
    try {
      await api.products.update(productId, { status: newStatus });
      fetchProducts();
    } catch (error) {
      console.error('Status update failed:', error);
    }
  };

  if (profile && !['admin', 'editor'].includes(profile.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="space-y-8">
      {error && <QuotaErrorBox error={error.message || String(error)} />}
      {/* Commerce Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Total Revenue', value: `₹${orders.reduce((acc, o) => acc + o.total, 0).toLocaleString()}`, icon: IndianRupee, change: '+12.4%', color: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Active Orders', value: orders.filter(o => o.status === 'pending').length, icon: ShoppingBag, change: 'Pending', color: 'text-stone-600 dark:text-stone-300' },
          { label: 'Catalog Items', value: products.length, icon: Package, change: 'Active', color: 'text-stone-600 dark:text-stone-300' },
          { label: 'Avg. Order', value: `₹${orders.length > 0 ? Math.round(orders.reduce((acc, o) => acc + o.total, 0) / orders.length).toLocaleString() : 0}`, icon: TrendingUp, change: 'Steady', color: 'text-emerald-600 dark:text-emerald-400' },
        ].map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: i * 0.04 }}
            className="bg-white dark:bg-stone-900 p-5 sm:p-6 rounded-2xl border border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700 transition-colors group"
          >
            <div className="flex items-center justify-between mb-4">
              <p className="text-stone-500 dark:text-stone-400 text-xs font-semibold">{stat.label}</p>
              <span className={`text-xs font-semibold tabular-nums ${stat.color}`}>
                {stat.change}
              </span>
            </div>
            <div className="flex items-end justify-between">
              <h3 className="text-2xl sm:text-3xl font-display font-bold text-stone-900 dark:text-white tracking-tight tabular-nums">{stat.value}</h3>
              <stat.icon size={20} className="text-stone-300 dark:text-stone-600 group-hover:text-emerald-500 transition-colors" />
            </div>
          </motion.div>
        ))}
      </div>

      {/* Commerce Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
           <div className="flex bg-stone-100 dark:bg-stone-800/70 p-1 rounded-xl w-fit border border-stone-200/70 dark:border-stone-800 transition-colors">
              <button 
                type="button"
                onClick={() => setTab('products')}
                className={`px-4 sm:px-5 py-2 min-h-[38px] rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${tab === 'products' ? 'bg-white dark:bg-stone-900 shadow-sm text-stone-900 dark:text-white' : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'}`}
              >
                Products
              </button>
              <button 
                type="button"
                onClick={() => setTab('orders')}
                className={`px-4 sm:px-5 py-2 min-h-[38px] rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${tab === 'orders' ? 'bg-white dark:bg-stone-900 shadow-sm text-stone-900 dark:text-white' : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'}`}
              >
                Orders
              </button>
           </div>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative group w-full sm:w-auto">
            <input 
              type="text"
              placeholder="Search products or orders..."
              aria-label="Search products or orders"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl pl-10 pr-4 py-2.5 min-h-[42px] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-colors text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-stone-500 w-full sm:w-56"
            />
            <Filter size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 group-focus-within:text-emerald-500 transition-colors" />
          </div>
          
          <div className="flex gap-2.5 w-full sm:w-auto relative">
            <button 
              type="button"
              onClick={() => setShowFilterMenu(!showFilterMenu)}
              className={`flex-1 sm:flex-none justify-center px-4 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold border transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${showFilterMenu || filterCategory !== 'All' || filterStatus !== 'All' ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800' : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800'}`}
            >
              <Filter size={15} />
              <span>Filters {(filterCategory !== 'All' || filterStatus !== 'All') ? '(Active)' : ''}</span>
            </button>

            <AnimatePresence>
              {showFilterMenu && (
                <>
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setShowFilterMenu(false)} 
                  />
                  <motion.div 
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    className="absolute right-0 top-full mt-2 w-60 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-xl p-4 z-50 space-y-4"
                  >
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 px-1 block">Category</label>
                      <div className="flex flex-wrap gap-1.5">
                        {['All', 'Home', 'Personal Care', 'Kitchen', 'Accessories'].map(cat => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setFilterCategory(cat)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${filterCategory === cat ? 'bg-emerald-600 text-white' : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'}`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 px-1 block">Status</label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {['All', 'active', 'archived', ...(tab === 'orders' ? ['pending', 'completed'] : [])].map(status => (
                          <button
                            key={status}
                            type="button"
                            onClick={() => setFilterStatus(status)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${filterStatus === status ? 'bg-stone-900 dark:bg-emerald-600 text-white' : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'}`}
                          >
                            {status === 'archived' ? 'Not Active' : status}
                          </button>
                        ))}
                      </div>
                    </div>
                    {(filterCategory !== 'All' || filterStatus !== 'All') && (
                      <button 
                        type="button"
                        onClick={() => {
                          setFilterCategory('All');
                          setFilterStatus('All');
                        }}
                        className="w-full py-2 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white text-center"
                      >
                        Reset Filters
                      </button>
                    )}
                    {profile?.role === 'admin' && (
                      <div className="pt-3 border-t border-stone-100 dark:border-stone-800">
                        <button 
                          type="button"
                          onClick={() => {
                            setShowFilterMenu(false);
                            setShowPurgeModal(true);
                          }}
                          className="w-full py-2 flex items-center justify-center gap-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors"
                        >
                          <Trash2 size={13} />
                          Delete All {tab === 'products' ? 'Products' : 'Orders'}
                        </button>
                      </div>
                    )}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
            
            <button 
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setNewProduct({
                  name: '',
                  price: '',
                  stock: '',
                  category: 'Home',
                  images: [],
                  newImageUrl: ''
                });
                setShowAddModal(true);
              }}
              className="flex-1 sm:flex-none justify-center bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 min-h-[42px] rounded-xl font-semibold flex items-center gap-2 transition-colors text-xs sm:text-sm whitespace-nowrap shrink-0"
            >
              <Plus size={17} /> <span>Add Product</span>
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {tab === 'products' ? (
            <div className="grid grid-cols-1 gap-6">
              <div className="hidden lg:block bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm overflow-hidden transition-colors">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-stone-50 dark:bg-stone-950 border-b border-stone-200/70 dark:border-stone-800">
                      <tr>
                        <th className="px-6 py-4 text-xs font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider">Product</th>
                        <th className="px-6 py-4 text-xs font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider">Category</th>
                        <th className="px-6 py-4 text-xs font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider">Price</th>
                        <th className="px-6 py-4 text-xs font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider">Stock</th>
                        <th className="px-6 py-4 text-xs font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-4 text-xs font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                      {filteredProducts.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-6 py-20 text-center">
                            <div className="flex flex-col items-center gap-2 text-stone-500 dark:text-stone-400">
                               <Package size={36} strokeWidth={1.25} />
                               <p className="font-medium text-sm">No products match your filters</p>
                            </div>
                          </td>
                        </tr>
                      ) : filteredProducts.map((p) => (
                        <tr key={p._id || p.id} className="group transition-colors hover:bg-stone-50 dark:hover:bg-stone-800/40">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 overflow-hidden shrink-0">
                                <ImageCarousel images={p.images} />
                              </div>
                              <div>
                                <p className="text-sm font-bold text-stone-900 dark:text-white tracking-tight">{p.name}</p>
                                <p className="text-xs text-stone-500 dark:text-stone-400 font-mono tabular-nums">#{(p._id || p.id).substring(0, 8)}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <span className="text-sm text-stone-700 dark:text-stone-300 font-medium">{p.category}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm font-bold text-stone-900 dark:text-white tabular-nums">₹{p.price.toLocaleString() ?? '0'}</td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-14 h-1.5 bg-stone-100 dark:bg-stone-800 rounded-full overflow-hidden">
                                <div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, (p.stock / 100) * 100)}%` }}></div>
                              </div>
                              <span className="text-xs text-stone-600 dark:text-stone-300 font-medium tabular-nums">{p.stock} units</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <select 
                              value={p.status}
                              aria-label={`${p.name} status`}
                              onChange={(e) => handleStatusUpdate(p._id || p.id, e.target.value)}
                              className={`text-xs font-semibold px-3 py-1.5 rounded-xl border cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-colors
                                ${p.status === 'active' ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/50' : 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/50'}`}
                            >
                              <option value="active" className="bg-white dark:bg-stone-900 text-emerald-700 dark:text-emerald-300">Active</option>
                              <option value="archived" className="bg-white dark:bg-stone-900 text-rose-700 dark:text-rose-300">Not Active</option>
                            </select>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button 
                                type="button"
                                onClick={() => handleSimulateBuy(p)}
                                disabled={p.stock <= 0 || p.status !== 'active'}
                                className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold transition-colors border flex items-center gap-1.5 whitespace-nowrap ${
                                  p.stock > 0 && p.status === 'active'
                                  ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-600 hover:text-white border-emerald-200 dark:border-emerald-900/50' 
                                  : 'text-stone-400 dark:text-stone-500 bg-stone-100 dark:bg-stone-800 border-stone-200 dark:border-stone-700 cursor-not-allowed'
                                }`}
                              >
                                <ShoppingBag size={14} />
                                {p.status !== 'active' ? 'Disabled' : p.stock > 0 ? 'Test Order' : 'Out of Stock'}
                              </button>
                              <button 
                                type="button"
                                onClick={() => initiateEdit(p)}
                                aria-label={`Edit ${p.name}`}
                                className="min-w-[38px] min-h-[38px] flex items-center justify-center text-stone-500 dark:text-stone-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded-xl transition-colors"
                                title="Edit Product"
                              >
                                <MoreHorizontal size={18} />
                              </button>
                              <button 
                                type="button"
                                onClick={() => initiateDelete(p)}
                                aria-label={`Delete ${p.name}`}
                                className="min-w-[38px] min-h-[38px] flex items-center justify-center text-stone-500 dark:text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition-colors"
                                title="Delete Product"
                              >
                                <Trash2 size={17} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="lg:hidden grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredProducts.length === 0 ? (
                  <div className="col-span-full bg-white dark:bg-stone-900 p-12 rounded-2xl border border-stone-200 dark:border-stone-800 flex flex-col items-center gap-2 text-stone-500 dark:text-stone-400 text-center">
                    <Package size={36} strokeWidth={1.25} />
                    <p className="font-medium text-sm">No products match your filters</p>
                  </div>
                ) : filteredProducts.map((p) => (
                  <div key={p._id || p.id} className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm flex flex-col gap-4 transition-colors">
                    <div className="flex gap-4">
                      <div className="w-20 h-20 rounded-xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 overflow-hidden shrink-0">
                        <ImageCarousel images={p.images} />
                      </div>
                      <div className="flex-1 flex flex-col min-w-0">
                        <div className="flex justify-between items-start gap-2">
                          <div className="min-w-0">
                            <h4 className="font-bold text-stone-900 dark:text-white truncate">{p.name}</h4>
                            <p className="text-xs text-stone-500 dark:text-stone-400">{p.category}</p>
                          </div>
                          <select 
                            value={p.status}
                            aria-label={`${p.name} status`}
                            onChange={(e) => handleStatusUpdate(p._id || p.id, e.target.value)}
                            className={`text-xs font-semibold px-2.5 py-1 rounded-lg border shrink-0
                              ${p.status === 'active' ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/50' : 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/50'}`}
                          >
                            <option value="active">Active</option>
                            <option value="archived">Not Active</option>
                          </select>
                        </div>
                        <div className="flex items-baseline gap-3 mt-auto pt-2">
                          <p className="text-lg font-bold text-stone-900 dark:text-white tabular-nums">₹{p.price.toLocaleString()}</p>
                          <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">{p.stock} in stock</p>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSimulateBuy(p)}
                        disabled={p.stock <= 0 || p.status !== 'active'}
                        className={`flex-1 py-2 min-h-[40px] rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-colors ${
                          p.stock > 0 && p.status === 'active'
                            ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50'
                            : 'text-stone-400 bg-stone-100 dark:bg-stone-800 border-stone-200 dark:border-stone-700 cursor-not-allowed'
                        }`}
                      >
                        <ShoppingBag size={14} />
                        {p.status !== 'active' ? 'Disabled' : p.stock > 0 ? 'Test Order' : 'Out of Stock'}
                      </button>
                      <button
                        type="button"
                        onClick={() => initiateEdit(p)}
                        aria-label={`Edit ${p.name}`}
                        className="px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => initiateDelete(p)}
                        aria-label={`Delete ${p.name}`}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-3.5">
                  {filteredOrders.length === 0 ? (
                    <div className="bg-white dark:bg-stone-900 p-16 rounded-2xl sm:rounded-3xl border border-stone-200 dark:border-stone-800 flex flex-col items-center justify-center text-stone-500 dark:text-stone-400 gap-3 transition-colors">
                       <ShoppingBag size={40} strokeWidth={1.25} />
                       <p className="font-medium text-sm">No orders found</p>
                    </div>
                  ) : filteredOrders.map((o) => (
                    <div 
                      key={o._id || o.id} 
                      onClick={() => setSelectedOrder(o)}
                      className="bg-white dark:bg-stone-900 p-4 sm:p-5 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 group cursor-pointer hover:border-emerald-500 dark:hover:border-emerald-600 transition-colors"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-stone-50 dark:bg-stone-800 flex items-center justify-center text-stone-500 dark:text-stone-400 group-hover:bg-emerald-50 dark:group-hover:bg-emerald-950/30 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors shrink-0">
                          <ShoppingBag size={20} />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-serif font-bold text-stone-900 dark:text-white text-base tracking-tight tabular-nums">Order #{(o._id || o.id).substring(0, 6)}</h4>
                          <p className="text-xs text-stone-500 dark:text-stone-400 truncate tabular-nums">
                            {o.customerName || 'Guest'} · {o.createdAt ? new Date(o.createdAt).toLocaleDateString() : 'Recent'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-5 pl-15 sm:pl-0">
                         <div className="sm:text-right">
                            <p className="text-base font-serif font-bold text-stone-900 dark:text-white tabular-nums">₹{o.total.toLocaleString()}</p>
                            <p className="text-xs text-stone-500 dark:text-stone-400 capitalize">{o.status}</p>
                         </div>
                         <ChevronRight size={18} className="text-stone-400 dark:text-stone-500 group-hover:text-emerald-500 transition-colors shrink-0" />
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="space-y-5">
                   <div className="bg-white dark:bg-stone-900 p-6 rounded-2xl sm:rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm transition-colors">
                      <h3 className="text-xs font-semibold text-stone-500 dark:text-stone-400 mb-6">Fulfillment Overview</h3>
                       <div className="space-y-5">
                          <div className="flex items-center gap-4">
                             <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/40 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                                <Clock size={20} />
                             </div>
                             <div>
                                <p className="text-2xl font-serif font-bold text-stone-900 dark:text-white tabular-nums">{orders.filter(o => o.status === 'pending').length}</p>
                                <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">Pending Orders</p>
                             </div>
                          </div>
                          <div className="flex items-center gap-4">
                             <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                                <CheckCircle2 size={20} />
                             </div>
                             <div>
                                <p className="text-2xl font-serif font-bold text-stone-900 dark:text-white tabular-nums">{orders.filter(o => o.status === 'completed').length}</p>
                                <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">Completed Orders</p>
                             </div>
                          </div>
                       </div>
                   </div>

                   <div className="bg-stone-900 dark:bg-stone-950 text-white p-6 rounded-2xl sm:rounded-3xl shadow-sm border border-stone-800">
                      <h3 className="text-xs font-semibold text-emerald-400 flex items-center gap-2 mb-5">
                        <TrendingUp size={15} />
                        Revenue Target
                      </h3>
                      <div>
                        <div className="flex mb-3 items-center justify-between">
                          <span className="text-xs font-medium text-stone-300">
                            {orders.length > 0 ? 'Goal Progress' : 'Getting Started'}
                          </span>
                          <span className="text-lg font-serif font-bold text-white tabular-nums">
                            {Math.min(100, Math.round((orders.reduce((acc, o) => acc + o.total, 0) / 15000) * 100))}%
                          </span>
                        </div>
                        <div className="overflow-hidden h-2 mb-4 flex rounded-full bg-stone-800">
                          <div 
                            style={{ width: `${Math.min(100, (orders.reduce((acc, o) => acc + o.total, 0) / 15000) * 100)}%` }} 
                            className="bg-emerald-500 transition-all duration-700"
                          />
                        </div>
                      </div>
                      <p className="text-stone-300 text-xs leading-relaxed tabular-nums">
                        <span className="text-white font-semibold">₹{orders.reduce((acc, o) => acc + o.total, 0).toLocaleString()}</span> earned toward your ₹15,000 target.
                      </p>
                   </div>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Add Product Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 12 }}
              className="relative w-full max-w-2xl max-h-[90vh] bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col border border-stone-200 dark:border-stone-800 transition-colors"
            >
              <div className="p-5 sm:p-6 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    {editingProduct ? <MoreHorizontal size={20} /> : <Plus size={20} />}
                  </div>
                  <h3 className="text-xl font-serif font-bold text-stone-900 dark:text-white">{editingProduct ? 'Edit Product' : 'Add Product'}</h3>
                </div>
                <button type="button" aria-label="Close product dialog" onClick={() => setShowAddModal(false)} className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"><X size={18} /></button>
              </div>

              <form onSubmit={handleAddProduct} className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
                {errorMessage && (
                  <p className="text-sm text-rose-600 mb-2">{errorMessage}</p>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-stone-400 dark:text-stone-500 uppercase tracking-widest px-1">Product Name</label>
                    <input 
                      required
                      value={newProduct.name}
                      onChange={(e) => setNewProduct({...newProduct, name: e.target.value})}
                      className="w-full bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-2xl px-4 py-3 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all placeholder:text-stone-300 dark:placeholder:text-stone-700"
                      placeholder="Ex: Luxury Sandalwood Soap"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-stone-400 dark:text-stone-500 uppercase tracking-widest px-1">Category</label>
                    <select 
                      value={newProduct.category}
                      onChange={(e) => setNewProduct({...newProduct, category: e.target.value})}
                      className="w-full bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-2xl px-4 py-3 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all"
                    >
                      <option className="bg-white dark:bg-stone-900">Home</option>
                      <option className="bg-white dark:bg-stone-900">Personal Care</option>
                      <option className="bg-white dark:bg-stone-900">Kitchen</option>
                      <option className="bg-white dark:bg-stone-900">Accessories</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-stone-400 dark:text-stone-500 uppercase tracking-widest px-1">Price (₹)</label>
                    <input 
                      required
                      type="number"
                      step="0.01"
                      value={newProduct.price}
                      onChange={(e) => setNewProduct({...newProduct, price: e.target.value})}
                      className="w-full bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-2xl px-4 py-3 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all placeholder:text-stone-300 dark:placeholder:text-stone-700"
                      placeholder="0.00"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-stone-400 dark:text-stone-500 uppercase tracking-widest px-1">Inventory Level</label>
                    <input 
                      required
                      type="number"
                      value={newProduct.stock}
                      onChange={(e) => setNewProduct({...newProduct, stock: e.target.value})}
                      className="w-full bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-2xl px-4 py-3 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all placeholder:text-stone-300 dark:placeholder:text-stone-700"
                      placeholder="0"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <label className="text-[10px] font-bold text-stone-400 dark:text-stone-500 uppercase tracking-widest">Product Images</label>
                    <button 
                      type="button"
                      onClick={() => setShowMediaPicker(!showMediaPicker)}
                      className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 transition-colors uppercase tracking-widest flex items-center gap-1.5"
                    >
                      <ImageIcon size={12} /> {showMediaPicker ? 'Close Library' : 'Pick from Media Pool'}
                    </button>
                  </div>

                  <AnimatePresence>
                    {showMediaPicker && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="bg-stone-50 dark:bg-stone-950 border border-stone-100 dark:border-stone-800 rounded-[1.5rem] p-4 mb-4 overflow-hidden"
                      >
                        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-[200px] overflow-y-auto custom-scrollbar p-1">
                          {mediaItems.map((item) => (
                            <button
                              key={item._id || item.id}
                              type="button"
                              onClick={() => {
                                if (!newProduct.images.includes(item.url)) {
                                  setNewProduct(prev => ({ ...prev, images: [...prev.images, item.url] }));
                                }
                              }}
                              className={`aspect-square rounded-xl overflow-hidden border-2 transition-all relative group/item ${newProduct.images.includes(item.url) ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-transparent hover:border-emerald-500/50'}`}
                            >
                              <img src={item.url} className="w-full h-full object-cover" alt="" />
                              {newProduct.images.includes(item.url) && (
                                <div className="absolute inset-0 bg-emerald-500/20 flex items-center justify-center">
                                  <div className="bg-emerald-500 text-white rounded-full p-0.5">
                                    <Plus size={12} className="rotate-45" />
                                  </div>
                                </div>
                              )}
                            </button>
                          ))}
                          {mediaItems.length === 0 && (
                            <div className="col-span-full py-6 text-center">
                              <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest italic">No image artifacts found in library.</p>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <input 
                        value={newProduct.newImageUrl}
                        onChange={(e) => setNewProduct({...newProduct, newImageUrl: e.target.value})}
                        className="w-full bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-2xl pl-10 pr-4 py-3 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all placeholder:text-stone-300 dark:placeholder:text-stone-700"
                        placeholder="Paste image URL here..."
                      />
                      <LinkIcon size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400 dark:text-stone-600" />
                    </div>
                    <button 
                      type="button"
                      onClick={addImageUrl}
                      className="bg-stone-900 dark:bg-stone-800 text-white px-6 py-3 rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-stone-800 dark:hover:bg-emerald-600 transition-colors"
                    >
                      Add
                    </button>
                  </div>
                  
                  {newProduct.images.length === 0 && (
                    <div className="flex items-center justify-center p-8 text-stone-400 dark:text-stone-600">
                      <p className="text-xs font-bold uppercase tracking-widest italic">No images added. Add images to showcase the product.</p>
                    </div>
                  )}

                  {newProduct.images.length > 0 && (
                    <div className="flex flex-wrap gap-3 p-4 bg-stone-50 dark:bg-stone-950 rounded-3xl border border-stone-100 dark:border-stone-800 min-h-[100px] transition-colors">
                      {newProduct.images.map((img, i) => (
                        <div key={i} className="relative w-20 h-20 rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 group">
                          <img src={img} className="w-full h-full object-cover" alt="Product" />
                          <button 
                            type="button"
                            onClick={() => removeImage(i)}
                            className="absolute inset-0 bg-rose-500/80 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 min-h-[44px] rounded-xl font-semibold text-sm transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <div className="flex items-center justify-center gap-2">
                       <Loader2 size={16} className="animate-spin" />
                       {editingProduct ? 'Saving...' : 'Adding...'}
                    </div>
                  ) : editingProduct ? 'Save Changes' : 'Add Product'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteModal(false)}
              className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 12 }}
              className="relative w-full max-w-md bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden p-6 sm:p-7"
            >
              <div className="flex items-center gap-4 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-serif font-bold text-stone-900 dark:text-white">Delete Product</h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">Permanent removal</p>
                </div>
              </div>

              <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed mb-6">
                Are you sure you want to remove <span className="font-bold text-stone-900 dark:text-white">{productToDelete?.name}</span>? 
                This permanently deletes the product from your catalog.
              </p>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="flex-1 bg-rose-600 text-white py-3 min-h-[44px] rounded-xl font-semibold text-sm hover:bg-rose-700 transition-colors disabled:opacity-50"
                >
                  {isDeleting ? <Loader2 size={16} className="animate-spin mx-auto" /> : 'Delete Product'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="px-5 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 py-3 min-h-[44px] rounded-xl font-semibold text-sm hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPurgeModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPurgeModal(false)}
              className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 12 }}
              className="relative w-full max-w-md bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden p-6 sm:p-7"
            >
              <div className="flex items-center gap-4 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-serif font-bold text-stone-900 dark:text-white">Delete All {tab === 'products' ? 'Products' : 'Orders'}</h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">This action cannot be undone</p>
                </div>
              </div>

              <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed mb-6">
                Are you sure you want to delete all <span className="font-bold text-stone-900 dark:text-white">{tab}</span>? 
                This permanently clears the entire collection from the database.
              </p>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handlePurgeAll}
                  disabled={isPurging}
                  className="flex-1 bg-rose-600 text-white py-3 min-h-[44px] rounded-xl font-semibold text-sm hover:bg-rose-700 transition-colors disabled:opacity-50"
                >
                  {isPurging ? <Loader2 size={16} className="animate-spin mx-auto" /> : 'Delete All'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPurgeModal(false)}
                  className="px-5 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 py-3 min-h-[44px] rounded-xl font-semibold text-sm hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Order Details Drawer */}
      <AnimatePresence>
        {selectedOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-end" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedOrder(null)}
              className="absolute inset-0 bg-stone-950/50 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative w-full max-w-xl h-full bg-white dark:bg-stone-900 shadow-2xl flex flex-col border-l border-stone-200 dark:border-stone-800 transition-colors"
            >
              <div className="p-5 sm:p-7 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between transition-colors">
                <div className="flex items-center gap-3.5">
                   <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <ShoppingBag size={22} />
                   </div>
                   <div>
                      <h3 className="text-lg sm:text-xl font-serif font-bold text-stone-900 dark:text-white tabular-nums">Order #{(selectedOrder._id || selectedOrder.id).substring(0, 8)}</h3>
                      <p className="text-xs text-stone-500 dark:text-stone-400 font-semibold capitalize">{selectedOrder.status}</p>
                   </div>
                </div>
                <button type="button" aria-label="Close order details" onClick={() => setSelectedOrder(null)} className="min-w-[40px] min-h-[40px] flex items-center justify-center hover:bg-stone-100 dark:hover:bg-stone-800 rounded-xl text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white transition-colors">
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-8 custom-scrollbar">
                <section className="space-y-3">
                  <h4 className="text-xs font-semibold text-stone-500 dark:text-stone-400 px-1">Customer Details</h4>
                  <div className="bg-stone-50 dark:bg-stone-950 rounded-2xl p-5 border border-stone-200/70 dark:border-stone-800 grid grid-cols-1 md:grid-cols-2 gap-5 transition-colors">
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-white dark:bg-stone-900 rounded-xl text-stone-500 dark:text-stone-400 border border-stone-200/70 dark:border-stone-800">
                        <User size={16} />
                      </div>
                      <div>
                        <p className="text-xs text-stone-500 dark:text-stone-400 mb-0.5">Full Name</p>
                        <p className="text-sm font-bold text-stone-900 dark:text-white">{selectedOrder.customerName || 'Guest Customer'}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-white dark:bg-stone-900 rounded-xl text-stone-500 dark:text-stone-400 border border-stone-200/70 dark:border-stone-800">
                        <Mail size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-stone-500 dark:text-stone-400 mb-0.5">Email Address</p>
                        <p className="text-sm font-bold text-stone-900 dark:text-white truncate">{selectedOrder.customerEmail || 'Not provided'}</p>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="space-y-3">
                  <h4 className="text-xs font-semibold text-stone-500 dark:text-stone-400 px-1">Shipping &amp; Delivery</h4>
                  <div className="bg-stone-50 dark:bg-stone-950 rounded-2xl p-5 border border-stone-200/70 dark:border-stone-800 flex items-start gap-3.5 transition-colors">
                    <div className="p-2 bg-white dark:bg-stone-900 rounded-xl text-stone-500 dark:text-stone-400 border border-stone-200/70 dark:border-stone-800 shrink-0">
                      <MapPin size={16} />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-stone-500 dark:text-stone-400 mb-0.5">Delivery Address</p>
                      <p className="text-sm font-medium text-stone-700 dark:text-stone-300 leading-relaxed">
                        {selectedOrder.shippingAddress || 'Digital Delivery'}
                      </p>
                    </div>
                  </div>
                </section>

                <section className="space-y-3">
                  <h4 className="text-xs font-semibold text-stone-500 dark:text-stone-400 px-1 flex justify-between items-center">
                    <span>Order Items</span>
                    <span className="text-stone-900 dark:text-white tabular-nums">{(selectedOrder.items || []).length} items</span>
                  </h4>
                  <div className="space-y-2.5">
                    {(selectedOrder.items || []).map((item: any, i: number) => (
                      <div key={i} className="flex items-center justify-between gap-3 p-3.5 bg-white dark:bg-stone-950 border border-stone-200/70 dark:border-stone-800 rounded-2xl">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-11 h-11 rounded-xl bg-stone-50 dark:bg-stone-900 flex items-center justify-center text-stone-400 dark:text-stone-500 border border-stone-200/70 dark:border-stone-800 relative overflow-hidden shrink-0">
                            {item.images && item.images.length > 0 ? (
                              <img src={item.images[0]} className="w-full h-full object-cover" alt={item.name || 'Product'} />
                            ) : (
                              <Package size={18} />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-stone-900 dark:text-white truncate">{item.name || 'Product'}</p>
                            <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">Qty: {item.quantity || 1} · Unit: ₹{item.price || '0.00'}</p>
                          </div>
                        </div>
                        <p className="text-sm font-bold text-stone-900 dark:text-white tabular-nums shrink-0">₹{((item.price || 0) * (item.quantity || 1)).toFixed(2)}</p>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="pt-4 border-t border-stone-100 dark:border-stone-800">
                  <div className="bg-stone-900 dark:bg-stone-950 p-5 sm:p-6 rounded-2xl text-white border border-stone-800">
                    <div className="flex items-center gap-2 text-stone-300 mb-3">
                      <CreditCard size={14} />
                      <span className="text-xs font-semibold">Order Summary</span>
                    </div>
                    <div className="flex justify-between items-end border-t border-white/10 pt-3.5">
                      <span className="text-xs font-semibold text-stone-300">Total Amount</span>
                      <span className="text-2xl sm:text-3xl font-serif font-bold text-emerald-400 tabular-nums">₹{selectedOrder.total}</span>
                    </div>
                  </div>
                </section>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
