import React, { useState } from 'react';
import { Product, Supplier, SystemSettings, Invoice } from '../types';
import { Plus, Search, Trash2, Edit, AlertTriangle, ArrowUpDown, ChevronDown, Check, Save, Package, RefreshCw, Layers } from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  Cell 
} from 'recharts';

interface InventoryViewProps {
  products: Product[];
  suppliers: Supplier[];
  settings: SystemSettings;
  onUpdateProducts: (updatedProducts: Product[]) => void;
  invoices?: Invoice[];
  archivedInvoices?: Invoice[];
}

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const isUnderStock = data.stock <= data.alert;
    return (
      <div className="bg-slate-900 border border-slate-700 p-3 rounded-lg text-right text-xs shadow-xl font-sans">
        <p className="font-bold text-white mb-2">{data.fullName}</p>
        <div className="space-y-1.5 font-mono">
          <div className="flex justify-between gap-6">
            <span className="text-slate-450">المخزون الحالي:</span>
            <span className={isUnderStock ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
              {data.stock} قطعة
            </span>
          </div>
          <div className="flex justify-between gap-6 border-t border-slate-800 pt-1">
            <span className="text-slate-450">حد التنبيه للتوريد:</span>
            <span className="text-amber-500 font-bold">{data.alert} قطعة</span>
          </div>
          <div className="flex justify-between gap-6 border-t border-slate-800 pt-1">
            <span className="text-slate-450">المبيعات التاريخية:</span>
            <span className="text-indigo-400 font-bold">{data.sold} قطعة</span>
          </div>
          <div className="flex justify-between gap-6 border-t border-slate-800 pt-1">
            <span className="text-slate-450">حالة الصنف:</span>
            <span className={data.stock === 0 ? 'text-rose-500 font-bold animate-pulse' : isUnderStock ? 'text-amber-500 font-bold' : 'text-emerald-400'}>
              {data.stock === 0 ? 'نفد بالكامل!' : isUnderStock ? 'مخزون حرج!' : 'سليم وآمن'}
            </span>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

export default function InventoryView({ 
  products, 
  suppliers, 
  settings, 
  onUpdateProducts,
  invoices = [],
  archivedInvoices = []
}: InventoryViewProps) {
  // Filters & State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [sortField, setSortField] = useState<keyof Product>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [showHealthDashboard, setShowHealthDashboard] = useState(false);

  // Edit/Create Modal States
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [formData, setFormData] = useState<Partial<Product>>({});

  // Supplier supply panel states (فاتورة مشتريات جديدة)
  const [showSupplyPanel, setShowSupplyPanel] = useState(false);
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [supplyBatch, setSupplyBatch] = useState<{ productId: string; quantity: number; costLYD: number }[]>([]);
  const [tempSupplyItem, setTempSupplyItem] = useState({ productId: '', quantity: 1, costLYD: 0 });

  // Stock Health Popularity Analysis (Top 10 Most Popular Products)
  const productSalesMap: Record<string, number> = {};
  invoices.forEach(inv => {
    inv.items.forEach(item => {
      productSalesMap[item.productId] = (productSalesMap[item.productId] || 0) + item.quantity;
    });
  });
  archivedInvoices.forEach(inv => {
    inv.items.forEach(item => {
      productSalesMap[item.productId] = (productSalesMap[item.productId] || 0) + item.quantity;
    });
  });

  const productsWithSales = products.map(p => {
    const soldQty = productSalesMap[p.id] || 0;
    return {
      ...p,
      soldQty,
      isUnderStock: p.stock <= p.alertQuantity,
      isOutOfStock: p.stock === 0,
      shortName: p.name.length > 15 ? p.name.substring(0, 15) + '...' : p.name
    };
  });

  const sortedPopularProducts = [...productsWithSales].sort((a, b) => {
    if (b.soldQty !== a.soldQty) {
      return b.soldQty - a.soldQty;
    }
    return b.stock - a.stock;
  });

  const top10PopularProducts = sortedPopularProducts.slice(0, 10);

  const chartData = top10PopularProducts.map(p => ({
    name: p.shortName,
    fullName: p.name,
    stock: p.stock,
    alert: p.alertQuantity,
    sold: p.soldQty
  }));

  const categories = ['all', ...Array.from(new Set(products.map(p => p.category)))];

  // Helper calculation totals
  const totalInventoryLYDValue = products.reduce((total, p) => total + (p.costLYD * p.stock), 0);
  const totalRetailLYDValue = products.reduce((total, p) => total + (p.priceRetail * p.stock), 0);
  const lowStockItemsCount = products.filter(p => p.stock <= p.alertQuantity).length;
  const outOfStockCount = products.filter(p => p.stock === 0).length;

  // Sorting handler
  const handleSort = (field: keyof Product) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Open modal for editing
  const handleOpenEdit = (product: Product) => {
    setEditingProduct(product);
    setIsNewProduct(false);
    setFormData(product);
  };

  // Open modal for creating
  const handleOpenCreate = () => {
    setEditingProduct(null);
    setIsNewProduct(true);
    setFormData({
      id: `prod-${Date.now()}`,
      barcode: '',
      name: '',
      category: 'عام',
      costUSD: 0,
      costLYD: 0,
      priceRetail: 0,
      priceHalfWholesale: 0,
      priceWholesale: 0,
      stock: 0,
      alertQuantity: 5
    });
  };

  const handleDeleteProduct = (id: string) => {
    if (confirm('هل أنت متأكد من رغبتك في حذف هذا الصنف بالكامل من السجلات؟')) {
      const updated = products.filter(p => p.id !== id);
      onUpdateProducts(updated);
    }
  };

  // Safe form submission
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.barcode || !formData.name) {
      alert('الرجاء إدخال الرمز الشريطي والاسم الصنف كحقول إجبارية.');
      return;
    }

    // Auto calculate LYD cost or pricing if exchange rate used
    let finalCostLYD = formData.costLYD || 0;
    if (formData.costUSD && formData.costUSD > 0 && (!formData.costLYD || formData.costLYD === 0)) {
      finalCostLYD = formData.costUSD * settings.usdRate;
    }

    const finalProduct: Product = {
      id: formData.id || `prod-${Date.now()}`,
      barcode: formData.barcode,
      name: formData.name,
      category: formData.category || 'عام',
      costUSD: Number(formData.costUSD) || 0,
      costLYD: Number(finalCostLYD) || 0,
      priceRetail: Number(formData.priceRetail) || 0,
      priceHalfWholesale: Number(formData.priceHalfWholesale) || Number(formData.priceRetail),
      priceWholesale: Number(formData.priceWholesale) || Number(formData.priceRetail),
      stock: Number(formData.stock) || 0,
      alertQuantity: Number(formData.alertQuantity) || 5,
      expiryDate: formData.expiryDate || undefined
    };

    let updatedList: Product[];
    if (isNewProduct) {
      // Check duplicated barcode
      if (products.some(p => p.barcode === finalProduct.barcode)) {
        alert('ملاحظة أمان: هذا الباركود مسجل مسبقاً لصنف آخر في المنظومة!');
        return;
      }
      updatedList = [...products, finalProduct];
    } else {
      updatedList = products.map(p => p.id === finalProduct.id ? finalProduct : p);
    }

    onUpdateProducts(updatedList);
    setEditingProduct(null);
    setIsNewProduct(false);
    setFormData({});
  };

  // Procurement Invoice functions
  const handleAddSupplyItem = () => {
    if (!tempSupplyItem.productId) return;
    setSupplyBatch(prev => [...prev, { ...tempSupplyItem }]);
    setTempSupplyItem({ productId: '', quantity: 1, costLYD: 0 });
  };

  const handleSaveSupplyInvoice = () => {
    if (supplyBatch.length === 0) return;

    // Stock increase + average cost calculation
    const updated = products.map(product => {
      const supplyFound = supplyBatch.find(s => s.productId === product.id);
      if (supplyFound) {
        const newStock = product.stock + supplyFound.quantity;
        // Weighted Average Cost LYD
        // (Old Value + New Value) / Total Stock
        const totalOldCost = product.costLYD * product.stock;
        const totalNewCost = supplyFound.costLYD * supplyFound.quantity;
        const weightedCost = newStock > 0 ? (totalOldCost + totalNewCost) / newStock : supplyFound.costLYD;

        return {
          ...product,
          stock: newStock,
          costLYD: Number(weightedCost.toFixed(2))
        };
      }
      return product;
    });

    onUpdateProducts(updated);
    setSupplyBatch([]);
    setShowSupplyPanel(false);
    alert('تم تقييد فاتورة المشتريات وإضافة البضاعة للمخزن وتحديث متوسط التكلفة تلقائياً بنجاح.');
  };

  // Convert USD cost dynamic calculator helper inside the form
  const handleUSDPriceChange = (usdVal: number) => {
    const calcLYD = usdVal * settings.usdRate;
    setFormData(prev => ({
      ...prev,
      costUSD: usdVal,
      costLYD: Number(calcLYD.toFixed(2)),
      // Auto suggestion sell prices if empty to save time
      priceRetail: prev.priceRetail || Number((calcLYD * 1.25).toFixed(2)),
      priceHalfWholesale: prev.priceHalfWholesale || Number((calcLYD * 1.15).toFixed(2)),
      priceWholesale: prev.priceWholesale || Number((calcLYD * 1.10).toFixed(2))
    }));
  };

  // Filtering Logic
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.barcode.includes(searchTerm);
    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
    const matchesStock = 
      stockFilter === 'all' ? true :
      stockFilter === 'low' ? p.stock <= p.alertQuantity :
      stockFilter === 'out' ? p.stock === 0 : true;
    return matchesSearch && matchesCategory && matchesStock;
  });

  // Sort logic
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    let aVal = a[sortField] || '';
    let bVal = b[sortField] || '';

    if (typeof aVal === 'number' && typeof bVal === 'number') {
      return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
    }

    return sortDirection === 'asc' 
      ? String(aVal).localeCompare(String(bVal), 'ar-LY')
      : String(bVal).localeCompare(String(aVal), 'ar-LY');
  });

  return (
    <div className="space-y-6 text-right font-sans" dir="rtl">
      
      {/* Top statistical widgets */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 flex flex-col justify-between">
          <span className="text-xs text-slate-400">قيمة المشتريات بالمخزن (بسعر التكلفة)</span>
          <div className="text-xl font-bold font-mono text-white mt-1.5">{totalInventoryLYDValue.toLocaleString('ar-LY', { minimumFractionDigits: 2 })} د.ل</div>
          <span className="text-[10px] text-slate-500 mt-1 font-mono">ما يقابل تقريباً: ${(totalInventoryLYDValue / settings.usdRate).toFixed(0)}</span>
        </div>
        
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 flex flex-col justify-between">
          <span className="text-xs text-slate-400">القيمة التقديرية للبيع (القطاعي)</span>
          <div className="text-xl font-bold font-mono text-emerald-400 mt-1.5">{totalRetailLYDValue.toLocaleString('ar-LY', { minimumFractionDigits: 2 })} د.ل</div>
          <span className="text-[10px] text-slate-500 mt-1">الربح التقديري الإجمالي بالفروقات</span>
        </div>

        <div className="bg-slate-800 border border-slate-705 p-4 rounded-xl flex items-center justify-between border-amber-500/20">
          <div>
            <span className="text-xs text-slate-450 block">مخزون حرج / شارف على النفاد</span>
            <span className="text-xl font-mono font-bold text-amber-500">{lowStockItemsCount} أصناف</span>
          </div>
          <AlertTriangle className="w-8 h-8 text-amber-550/60" />
        </div>

        <div className="bg-slate-800 border border-slate-705 p-4 rounded-xl flex items-center justify-between border-rose-500/20">
          <div>
            <span className="text-xs text-slate-450 block">أصناف نفدت تماماً (جرد صفر)</span>
            <span className="text-xl font-mono font-bold text-rose-500">{outOfStockCount} أصناف</span>
          </div>
          <AlertTriangle className="w-8 h-8 text-rose-550/60" />
        </div>
      </div>

      {/* Stock Health Dashboard Section (Collapsible) */}
      {showHealthDashboard && (
        <div className="bg-slate-800 border border-slate-705 rounded-xl p-5 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-700/80 pb-3 flex-row-reverse text-right">
            <button
              type="button"
              onClick={() => setShowHealthDashboard(false)}
              className="text-slate-400 hover:text-white text-xs bg-slate-900 px-2.5 py-1 rounded transition-all cursor-pointer font-bold border border-slate-705 hover:border-slate-500"
            >
              إغلاق اللوحة ×
            </button>
            <div className="flex items-center gap-2 flex-row-reverse">
              <Layers className="w-5 h-5 text-indigo-400" />
              <div>
                <h3 className="text-sm font-bold text-white font-sans text-right">لوحة مؤشرات عافية المخزون (أقوى 10 أصناف مبيعات)</h3>
                <p className="text-[10px] text-slate-400 mt-0.5 font-sans text-right">
                  مقارنة مستويات الجرد المتاح مقابل حدود التنبيه لتفادي النقص في المنتجات الأكثر طلباً في المنظومة.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Right Side: Recharts Bar Chart */}
            <div className="lg:col-span-2 bg-slate-900/60 p-4 rounded-xl border border-slate-700/60 flex flex-col justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-300 mb-1 text-right">المخطط البياني لمستوى الجرد مقارنة بحد التنبيه</h4>
                <p className="text-[10px] text-slate-500 mb-4 font-sans text-right">الأعمدة الخلابة تمثل الجرد الفعلي (أخضر=سليم، أصفر=حرج، أحمر=منعدم) مقارنة بخط تيار حد التنبيه باللون البنفسجي.</p>
              </div>
              
              <div className="w-full h-80 bg-slate-950/20 rounded-lg p-2" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.4} />
                    <XAxis 
                      dataKey="name" 
                      stroke="#94a3b8" 
                      tick={{ fill: '#94a3b8', fontSize: 10 }} 
                      angle={-15}
                      textAnchor="end"
                      height={50}
                    />
                    <YAxis stroke="#94a3b8" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                    <Tooltip 
                      content={<CustomTooltip />}
                      cursor={{ fill: 'rgba(51, 65, 85, 0.3)' }}
                    />
                    <Legend 
                      verticalAlign="top" 
                      height={36} 
                      iconType="circle"
                      iconSize={8}
                      formatter={(value) => <span className="text-xs text-slate-350 font-sans mr-2">{value}</span>}
                    />
                    <Bar 
                      dataKey="stock" 
                      name="الجرد الحالي بالمخزن" 
                      radius={[4, 4, 0, 0]}
                    >
                      {chartData.map((entry, index) => {
                        const isUnder = entry.stock <= entry.alert;
                        const color = entry.stock === 0 
                          ? '#f43f5e' 
                          : isUnder 
                          ? '#eab308' 
                          : '#10b981';
                        return <Cell key={`cell-${index}`} fill={color} />;
                      })}
                    </Bar>
                    <Bar 
                      dataKey="alert" 
                      name="حد التنبيه للتوريد" 
                      fill="#6366f1" 
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Left Side: Textual Insight Analysis list */}
            <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-700/60 flex flex-col justify-between space-y-4">
              <div>
                <h4 className="text-xs font-bold text-slate-300 mb-1 text-right">المؤشرات التحليلية لأهم 10 منتجات طلباً</h4>
                <p className="text-[10px] text-slate-500 font-sans text-right">المنتجات الأكثر تداولاً مقاسة بحجم الكمية المباعة الكلية بالمنظومة.</p>
              </div>

              {chartData.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-center p-6 text-slate-500 text-xs">
                  لا توجد مبيعات مسجلة بعد لحساب مؤشرات الأكثر تداولاً. سيتم تحديث المؤشرات تلقائياً فور تسجيل مبيعات بالمنظومة.
                </div>
              ) : (
                <div className="divide-y divide-slate-800 flex-1 overflow-y-auto max-h-[240px] pr-1" style={{ scrollbarWidth: 'thin' }}>
                  {top10PopularProducts.map((p, idx) => {
                    const isUnder = p.stock <= p.alertQuantity;
                    const isZero = p.stock === 0;
                    return (
                      <div key={p.id} className="py-2 flex items-center justify-between text-xs gap-2">
                        <div className="min-w-0 flex-1 text-right">
                          <p className="font-bold text-slate-100 truncate">{p.name}</p>
                          <span className="text-[9px] text-slate-500 font-mono">المرتبة #{idx + 1} • مبيعات: {p.soldQty} قطعة</span>
                        </div>
                        <div className="text-left shrink-0">
                          <span className="font-mono text-xs font-bold text-slate-200 block">{p.stock} قطعة</span>
                          <span className={`text-[9px] font-sans ${isZero ? 'text-rose-500 font-bold animate-pulse' : isUnder ? 'text-yellow-500 font-bold' : 'text-emerald-400 font-bold'}`}>
                            {isZero ? 'منعدم تماماً!' : isUnder ? 'مستودع حرج!' : 'سليم وآمن'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Overall Health Score Card footer */}
              <div className="bg-slate-950/40 border border-slate-800 p-3 rounded-lg text-right">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-sans">معدل سلامة أصناف الطلب الإجمالي:</span>
                  {(() => {
                    const criticalCount = top10PopularProducts.filter(p => p.stock <= p.alertQuantity).length;
                    const safetyPercent = top10PopularProducts.length > 0 
                      ? Math.round(((top10PopularProducts.length - criticalCount) / top10PopularProducts.length) * 100) 
                      : 100;
                    return (
                      <span className={`font-black font-mono text-sm ${safetyPercent > 70 ? 'text-emerald-400' : safetyPercent > 40 ? 'text-yellow-500' : 'text-rose-500'}`}>
                        {safetyPercent}% سليمة
                      </span>
                    );
                  })()}
                </div>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* Main filter interface & Action Button bar */}
      <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="text-md font-bold text-white flex items-center gap-1.5 font-sans">
              <Package className="w-5 h-5 text-indigo-400" />
              <span>جرد المخزن والتحكم بالأصناف</span>
            </h3>
            <span className="text-xs bg-slate-900 px-2 py-0.5 rounded-full text-indigo-300 font-mono font-bold">
              {products.length} صنف مسجل
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Stock Health Dashboard Toggle Button */}
            <button
              type="button"
              onClick={() => setShowHealthDashboard(prev => !prev)}
              className={`px-3 py-1.5 text-xs text-white rounded-lg font-bold flex items-center gap-1.5 cursor-pointer transition-all border ${showHealthDashboard ? 'bg-indigo-600 border-indigo-500 shadow-md' : 'bg-slate-700 hover:bg-slate-650 border-slate-600'}`}
            >
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              <span>مؤشرات صحة المخزون</span>
            </button>

            {/* Supplies invoice Trigger Button */}
            <button
              type="button"
              onClick={() => setShowSupplyPanel(prev => !prev)}
              className={`px-3 py-1.5 text-xs text-white rounded-lg font-bold flex items-center gap-1 cursor-pointer transition-all border ${showSupplyPanel ? 'bg-indigo-650 border-indigo-500' : 'bg-slate-700 hover:bg-slate-650 border-slate-600'}`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>فاتورة مشتريات (توريد)</span>
            </button>

            {/* Create New Product Dialog Button */}
            <button
              type="button"
              onClick={handleOpenCreate}
              className="px-4 py-1.5 text-xs bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold flex items-center gap-1 cursor-pointer transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>إدخال صنف جديد</span>
            </button>
          </div>
        </div>

        {/* Collapsible incoming supplies registry (مشتريات الجرد) */}
        {showSupplyPanel && (
          <div className="p-4 bg-slate-900/60 border border-slate-700/80 rounded-xl space-y-4">
            <h4 className="text-xs font-bold text-indigo-300 border-b border-indigo-500/20 pb-2">سند مشتريات وتحديث أسعار التكلفة والمتوسطات</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">اختر المورد المقيد</label>
                <select
                  value={selectedSupplierId}
                  onChange={(e) => setSelectedSupplierId(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded p-1.5 text-xs focus:outline-hidden"
                >
                  <option value="">-- بدون مورد --</option>
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 mb-1">اختر الصنف المراد توريده</label>
                <select
                  value={tempSupplyItem.productId}
                  onChange={(e) => {
                    const matchedProd = products.find(p => p.id === e.target.value);
                    setTempSupplyItem(prev => ({ 
                      ...prev, 
                      productId: e.target.value,
                      costLYD: matchedProd ? matchedProd.costLYD : 0
                    }));
                  }}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded p-1.5 text-xs focus:outline-hidden"
                >
                  <option value="">-- اختر صنف للمخالفات --</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} (التكلفة: {p.costLYD} د.ل)</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">الكمية الواردة</label>
                  <input
                    type="number"
                    min="1"
                    value={tempSupplyItem.quantity}
                    onChange={(e) => setTempSupplyItem(prev => ({ ...prev, quantity: Math.max(1, parseInt(e.target.value) || 1) }))}
                    className="w-full bg-slate-800 border border-slate-705 rounded p-1.5 text-xs text-white text-center font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">سعر شراء التكلفة الفعلي (د.ل)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={tempSupplyItem.costLYD}
                    onChange={(e) => setTempSupplyItem(prev => ({ ...prev, costLYD: Math.max(0, parseFloat(e.target.value) || 0) }))}
                    className="w-full bg-slate-800 border border-slate-705 rounded p-1.5 text-xs text-white text-center font-mono"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddSupplyItem}
                className="w-full bg-indigo-650 hover:bg-indigo-600 text-white font-bold py-1.5 rounded text-xs cursor-pointer flex justify-center items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة للسند</span>
              </button>
            </div>

            {/* Supply batch listings */}
            {supplyBatch.length > 0 && (
              <div className="border border-slate-700 bg-slate-950/40 rounded-lg p-3">
                <table className="w-full text-xs text-right text-slate-300">
                  <thead>
                    <tr className="border-b border-slate-800 text-[10px] text-slate-450">
                      <th className="pb-1.5">اسم الصنف</th>
                      <th className="pb-1.5 text-center">الكمية</th>
                      <th className="pb-1.5 text-left">التكلفة (د.ل)</th>
                      <th className="pb-1.5 text-left">قيمة الدفعة</th>
                      <th className="pb-1.5 text-center">إجراء</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850">
                    {supplyBatch.map((batch, index) => {
                      const item = products.find(p => p.id === batch.productId);
                      return (
                        <tr key={index} className="hover:text-white">
                          <td className="py-2">{item?.name}</td>
                          <td className="py-2 text-center font-mono font-bold text-white">{batch.quantity}</td>
                          <td className="py-2 text-left font-mono">{batch.costLYD.toFixed(2)}</td>
                          <td className="py-2 text-left font-mono font-bold text-emerald-400">{(batch.quantity * batch.costLYD).toFixed(2)}</td>
                          <td className="py-2 text-center">
                            <button
                              type="button"
                              onClick={() => setSupplyBatch(prev => prev.filter((_, i) => i !== index))}
                              className="text-slate-550 hover:text-rose-400 cursor-pointer"
                            >
                              حذف
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                <div className="mt-3 flex justify-between items-center border-t border-slate-800 pt-3">
                  <span className="text-xs text-slate-400">إجمالي فاتورة الشراء المورّدة:</span>
                  <span className="font-mono text-emerald-400 font-bold text-sm">
                    {supplyBatch.reduce((sum, s) => sum + (s.quantity * s.costLYD), 0).toFixed(2)} د.ل
                  </span>
                </div>

                <div className="flex justify-end gap-2 mt-4">
                  <button
                    type="button"
                    onClick={() => { setSupplyBatch([]); setShowSupplyPanel(false); }}
                    className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-400 rounded-lg text-xs cursor-pointer"
                  >
                    إلغاء الكل
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveSupplyInvoice}
                    className="px-4 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold cursor-pointer"
                  >
                    اعتماد السند وزيادة المخزون
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Searching, Stock Filtering & Expirations */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative">
            <input
              type="text"
              placeholder="ابحث بباركود الصنف أو بالاسم..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pr-10 pl-3 py-1.5 bg-slate-900 border border-slate-650 rounded-lg text-white font-sans text-xs"
            />
            <Search className="absolute right-3 top-2 w-4.5 h-4.5 text-slate-500" />
          </div>

          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-slate-900 border border-slate-650 text-white text-xs rounded-lg p-1.5 focus:outline-hidden cursor-pointer"
            >
              <option value="all">التصنيف: الكل</option>
              {categories.filter(c => c !== 'all').map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex bg-slate-900 p-0.5 rounded-lg border border-slate-650 gap-0.5">
              <button
                type="button"
                onClick={() => setStockFilter('all')}
                className={`flex-1 py-1 text-[11px] rounded transition-all cursor-pointer ${stockFilter === 'all' ? 'bg-slate-700 text-white font-bold' : 'text-slate-400 hover:text-white'}`}
              >
                الكل
              </button>
              <button
                type="button"
                onClick={() => setStockFilter('low')}
                className={`flex-1 py-1 text-[11px] rounded transition-all cursor-pointer ${stockFilter === 'low' ? 'bg-amber-600 text-white font-bold' : 'text-slate-400 hover:text-white'}`}
              >
                المتنهي قريباً
              </button>
              <button
                type="button"
                onClick={() => setStockFilter('out')}
                className={`flex-1 py-1 text-[11px] rounded transition-all cursor-pointer ${stockFilter === 'out' ? 'bg-rose-650 text-white font-bold' : 'text-slate-400 hover:text-white'}`}
              >
                المنعدم
              </button>
            </div>
          </div>

          <div className="text-left text-xs text-slate-450 self-center">
            تصفية النتائج: <strong className="text-white font-mono">{filteredProducts.length}</strong> من <strong className="text-white font-mono">{products.length}</strong>
          </div>
        </div>

        {/* Master Excel-like products table */}
        <div className="overflow-x-auto border border-slate-700 rounded-lg bg-slate-900/60 max-h-[50vh]">
          <table className="w-full text-right text-xs text-slate-300">
            <thead className="bg-slate-800 text-slate-400 text-[10px] uppercase font-bold sticky top-0">
              <tr className="border-b border-slate-705">
                <th className="p-3 text-right">
                  <button type="button" onClick={() => handleSort('barcode')} className="flex items-center gap-1 hover:text-white cursor-pointer select-none">
                    <span>الرمز الشريطي</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="p-3 text-right">
                  <button type="button" onClick={() => handleSort('name')} className="flex items-center gap-1 hover:text-white cursor-pointer select-none">
                    <span>اسم الصنف</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="p-3 text-right">التصنيف</th>
                <th className="p-3 text-left">التكلفة (د.ل)</th>
                <th className="p-3 text-left">بيع قطاعي</th>
                <th className="p-3 text-left">نصف جملة</th>
                <th className="p-3 text-left">جملة</th>
                <th className="p-3 text-left text-emerald-400">صافي الربح</th>
                <th className="p-3 text-center">الجرد المتاح</th>
                <th className="p-3 text-center">الصلاحية</th>
                <th className="p-3 text-center">تفاصيل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {sortedProducts.map((p) => {
                const isUnderStock = p.stock <= p.alertQuantity;
                const isZeroStock = p.stock === 0;
                const netProfit = p.priceRetail - p.costLYD;

                return (
                  <tr key={p.id} className="hover:bg-slate-800/65 group transition-colors">
                    <td className="p-3 font-mono font-medium text-slate-400 group-hover:text-white">{p.barcode}</td>
                    <td className="p-3 font-bold text-slate-100">{p.name}</td>
                    <td className="p-3 text-slate-400 font-sans">{p.category}</td>
                    <td className="p-3 text-left font-mono">{p.costLYD.toFixed(2)}</td>
                    <td className="p-3 text-left font-mono text-emerald-400 font-bold">{p.priceRetail.toFixed(2)}</td>
                    <td className="p-3 text-left font-mono text-amber-500">{p.priceHalfWholesale.toFixed(2)}</td>
                    <td className="p-3 text-left font-mono text-purple-400">{p.priceWholesale.toFixed(2)}</td>
                    <td className={`p-3 text-left font-mono font-bold ${netProfit > 0 ? 'text-emerald-400' : netProfit < 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                      {netProfit > 0 ? '+' : ''}{netProfit.toFixed(2)} د.ل
                    </td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-0.5 rounded-sm font-bold font-mono text-xs ${isZeroStock ? 'bg-rose-500/10 text-rose-500 border border-rose-500/15' : isUnderStock ? 'bg-amber-500/10 text-amber-500 border border-amber-500/15' : 'bg-slate-950 text-slate-350'}`}>
                        {p.stock}
                      </span>
                    </td>
                    <td className="p-3 text-center font-mono text-[10px] text-slate-450">
                      {p.expiryDate ? (
                        <span className={new Date(p.expiryDate) < new Date() ? 'text-rose-500 font-bold' : 'text-slate-400'}>
                          {p.expiryDate}
                        </span>
                      ) : '--'}
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex gap-2 justify-center">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(p)}
                          className="text-slate-400 hover:text-indigo-400 p-1 cursor-pointer"
                          title="تعديل هذا الصنف"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id)}
                          className="text-slate-500 hover:text-rose-450 p-1 cursor-pointer"
                          title="شطب الصنف"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit/Create Modal overlay */}
      {(editingProduct || isNewProduct) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 drop-shadow-xl overflow-y-auto">
          <div className="bg-slate-800 border border-slate-700 rounded-xl max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-slate-850 border-b border-slate-700 flex justify-between items-center flex-row-reverse text-right">
              <h3 className="text-md font-bold text-white">
                {isNewProduct ? 'إدخال صنف جديد بالجرد السحابي' : `تعديل الصنف: ${editingProduct?.name}`}
              </h3>
              <button
                type="button"
                onClick={() => { setEditingProduct(null); setIsNewProduct(false); }}
                className="text-slate-400 hover:text-white font-black text-xs cursor-pointer"
              >
                إلغاء
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">الرمز الشريطي (Barcode) *</label>
                  <input
                    type="text"
                    required
                    value={formData.barcode || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, barcode: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-650 rounded px-3 py-1.5 text-xs text-white text-right font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">تصنيف الصنف</label>
                  <input
                    type="text"
                    placeholder="ألبان، معلبات، منظفات..."
                    value={formData.category || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-650 rounded px-3 py-1.5 text-xs text-white text-right"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">الاسم التجاري الكامل للصنف *</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: مياه غيداء صحية 1 لتر"
                  value={formData.name || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full bg-slate-900 border border-slate-650 rounded px-3 py-1.5 text-xs text-white text-right"
                />
              </div>

              {/* Advanced Libyan import cost converters */}
              <div className="p-3 bg-slate-900/40 rounded-lg border border-slate-750 space-y-3">
                <span className="text-[10px] text-indigo-300 font-bold block">إدارة التكلفة وقيم التحويل (سوق الدولار)</span>
                
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">شراء التكلفة بالدولار ($) (اختياري)</label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={formData.costUSD || ''}
                      onChange={(e) => handleUSDPriceChange(parseFloat(e.target.value) || 0)}
                      className="w-full bg-slate-900 border border-slate-650 rounded px-2.5 py-1 text-xs text-white text-left font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">سعر التكلفة بالدينار المعتمد الكلي</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      placeholder="0.00"
                      value={formData.costLYD || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, costLYD: parseFloat(e.target.value) || 0 }))}
                      className="w-full bg-slate-900 border border-emerald-500/30 font-bold text-emerald-400 rounded px-2.5 py-1 text-xs text-left font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Prices sections */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">بيع قطاعي (دينار) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.priceRetail || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, priceRetail: parseFloat(e.target.value) || 0 }))}
                    className="w-full bg-slate-900 border border-emerald-500 font-bold text-emerald-350 rounded px-2.5 py-1 text-xs text-left font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">نصف جملة (دينار)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.priceHalfWholesale || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, priceHalfWholesale: parseFloat(e.target.value) || 0 }))}
                    className="w-full bg-slate-900 border border-slate-650 rounded px-2.5 py-1 text-xs text-left font-mono text-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">بيع جملة (دينار)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.priceWholesale || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, priceWholesale: parseFloat(e.target.value) || 0 }))}
                    className="w-full bg-slate-900 border border-slate-650 rounded px-2.5 py-1 text-xs text-left font-mono text-purple-400"
                  />
                </div>
              </div>

              {/* Stock controls */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">الكمية بالجرد</label>
                  <input
                    type="number"
                    required
                    value={formData.stock !== undefined ? formData.stock : ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, stock: parseInt(e.target.value) || 0 }))}
                    className="w-full bg-slate-900 border border-slate-650 rounded px-2.5 py-1 text-xs text-white text-center font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">الحد الأدنى للتنبيه</label>
                  <input
                    type="number"
                    required
                    value={formData.alertQuantity !== undefined ? formData.alertQuantity : ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, alertQuantity: parseInt(e.target.value) || 0 }))}
                    className="w-full bg-slate-900 border border-slate-650 rounded px-2.5 py-1 text-xs text-white text-center font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">تاريخ الصلاحية (اختياري)</label>
                  <input
                    type="date"
                    value={formData.expiryDate || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, expiryDate: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-650 rounded px-1.5 py-1 text-[10px] text-white text-center font-mono"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-700 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => { setEditingProduct(null); setIsNewProduct(false); }}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-250 text-xs font-bold rounded-lg cursor-pointer"
                >
                  إلغاء التراجع
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg cursor-pointer flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>حفظ وإدراج صنف للفروع</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
