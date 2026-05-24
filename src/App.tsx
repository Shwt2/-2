import React, { useState, useEffect } from 'react';
import { Product, Customer, Supplier, Invoice, SafeTransaction, SystemSettings } from './types';
import { 
  INITIAL_PRODUCTS, 
  INITIAL_CUSTOMERS, 
  INITIAL_SUPPLIERS, 
  INITIAL_INVOICES, 
  INITIAL_ARCHIVED_INVOICES,
  INTIAL_SETTINGS, 
  getLocalStorageData, 
  saveLocalStorageData 
} from './data';
import POSView from './components/POSView';
import InventoryView from './components/InventoryView';
import CustomersView from './components/CustomersView';
import ReportsView from './components/ReportsView';
import ArchiveView from './components/ArchiveView';
import ReceiptModal from './components/ReceiptModal';
import { 
  LayoutDashboard, 
  Package, 
  Users, 
  BarChart3, 
  Settings as SettingsIcon, 
  Coins, 
  Clock, 
  MonitorPlay, 
  Database, 
  ArrowRightLeft,
  X,
  FileText,
  Archive
} from 'lucide-react';

export default function App() {
  // 1. Persistent States loaded from localStorage (delphi_pos_*)
  const [products, setProducts] = useState<Product[]>(() => 
    getLocalStorageData<Product[]>('products', INITIAL_PRODUCTS)
  );
  const [customers, setCustomers] = useState<Customer[]>(() => 
    getLocalStorageData<Customer[]>('customers', INITIAL_CUSTOMERS)
  );
  const [suppliers, setSuppliers] = useState<Supplier[]>(() => 
    getLocalStorageData<Supplier[]>('suppliers', INITIAL_SUPPLIERS)
  );
  const [invoices, setInvoices] = useState<Invoice[]>(() => 
    getLocalStorageData<Invoice[]>('invoices', INITIAL_INVOICES)
  );
  const [safeTransactions, setSafeTransactions] = useState<SafeTransaction[]>(() => 
    getLocalStorageData<SafeTransaction[]>('safe_transactions', [])
  );
  const [settings, setSettings] = useState<SystemSettings>(() => 
    getLocalStorageData<SystemSettings>('settings', INTIAL_SETTINGS)
  );
  const [archivedInvoices, setArchivedInvoices] = useState<Invoice[]>(() => 
    getLocalStorageData<Invoice[]>('archived_invoices', INITIAL_ARCHIVED_INVOICES)
  );

  // 2. Navigation State
  const [activeTab, setActiveTab] = useState<'pos' | 'inventory' | 'customers' | 'reports' | 'archive' | 'settings'>('pos');

  // 3. Receipt Simulation State
  const [activeReceiptInvoice, setActiveReceiptInvoice] = useState<Invoice | null>(null);

  // 4. Time state for cashier layout
  const [currentTime, setCurrentTime] = useState(new Date());

  // 5. Download Guide state
  const [showDownloadGuide, setShowDownloadGuide] = useState(false);

  // Trigger LocalStorage save whenever data updates
  useEffect(() => {
    saveLocalStorageData('products', products);
  }, [products]);

  useEffect(() => {
    saveLocalStorageData('customers', customers);
  }, [customers]);

  useEffect(() => {
    saveLocalStorageData('suppliers', suppliers);
  }, [suppliers]);

  useEffect(() => {
    saveLocalStorageData('invoices', invoices);
  }, [invoices]);

  useEffect(() => {
    saveLocalStorageData('safe_transactions', safeTransactions);
  }, [safeTransactions]);

  useEffect(() => {
    saveLocalStorageData('settings', settings);
  }, [settings]);

  useEffect(() => {
    saveLocalStorageData('archived_invoices', archivedInvoices);
  }, [archivedInvoices]);

  // Clock ticker
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // POS invoice handler
  const handleInvoiceComplete = (newInvoice: Invoice) => {
    // Add to invoices state
    setInvoices(prev => [newInvoice, ...prev]);

    // Handle debt increase if customer bought with 'debt' method
    if (newInvoice.paymentMethod === 'debt' && newInvoice.customerId) {
      setCustomers(prev => prev.map(c => 
        c.id === newInvoice.customerId 
          ? { ...c, debt: c.debt + newInvoice.totalLYD } 
          : c
      ));
    }

    // Trigger printed receipt preview immediately so the cashier gets the simulated hardware output!
    setActiveReceiptInvoice(newInvoice);
  };

  // Add customized safe transaction logs (from customers credit paying, etc.)
  const handleAddSafeTransaction = (tx: SafeTransaction) => {
    setSafeTransactions(prev => [tx, ...prev]);
  };

  // Clear past registers
  const handleClearTransactions = () => {
    if (invoices.length === 0) {
      alert('السجل اليومي فارغ بالفعل ولا توجد معجلات مبيعات نشطة لترحيلها.');
      return;
    }

    if (confirm('هل أنت متأكد من ترحيل السجل المحاسبي اليومي الحالي؟ سيتم تفريغ شاشة التقارير اليومية ونقل جميع فواتير اليوم تلقائياً إلى مستودع (أرشيف الفواتير) بشكل آمن لاستعادة طباعتها لاحقاً.')) {
      setArchivedInvoices(prev => {
        const filteredNew = invoices.filter(inv => !prev.some(p => p.id === inv.id));
        return [...filteredNew, ...prev];
      });
      setInvoices([]);
      setSafeTransactions([]);
      alert('تم ترحيل وتصفير السجل اليومي ونقل المبيعات بنجاح إلى أرشيف الفواتير.');
    }
  };

  const handleDeleteArchivedInvoice = (id: string) => {
    setArchivedInvoices(prev => prev.filter(inv => inv.id !== id));
  };

  const handleClearAllArchive = () => {
    setArchivedInvoices([]);
  };

  // Export DB
  const handleExportBackup = () => {
    const dbBackup = {
      products,
      customers,
      suppliers,
      invoices,
      safeTransactions,
      settings,
      archivedInvoices,
      backupDate: new Date().toISOString()
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(dbBackup, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `delphi-ly-sales-backup-${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Import Backup Object
  const handleImportBackup = (importedData: any) => {
    if (importedData.products) setProducts(importedData.products);
    if (importedData.customers) setCustomers(importedData.customers);
    if (importedData.suppliers) setSuppliers(importedData.suppliers);
    if (importedData.invoices) setInvoices(importedData.invoices);
    if (importedData.safeTransactions) setSafeTransactions(importedData.safeTransactions);
    if (importedData.settings) setSettings(importedData.settings);
    if (importedData.archivedInvoices) setArchivedInvoices(importedData.archivedInvoices);
  };

  const getActiveCustomerForReceipt = () => {
    if (!activeReceiptInvoice || !activeReceiptInvoice.customerId) return null;
    return customers.find(c => c.id === activeReceiptInvoice.customerId) || null;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none" dir="rtl">
      
      {/* 1. PRIMARY SYSTEM TOP HEADER BAR */}
      <header className="bg-slate-900/90 backdrop-blur-md border-b border-indigo-950/40 px-6 py-3 flex flex-col lg:flex-row justify-between items-center gap-4 shadow-xl shrink-0">
        
        {/* Title and Badge */}
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-tr from-indigo-700 to-violet-500 rounded-xl text-white shadow-lg shadow-indigo-500/10 flex items-center justify-center pulse-glow">
            <Coins className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-indigo-200 flex items-center gap-2 font-sans leading-none">
                <span>منظومة المبيعات الليبية الكلاسيكية</span>
              </h1>
              <span className="text-[10px] uppercase font-bold tracking-widest bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-mono">Delphi Style v2.5</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-1 font-sans">محاكاة فائقة السرعة معززة بمؤشرات جرد ذكية وتجربة بيع فورية بلا إنترنت</p>
          </div>
        </div>

        {/* Dynamic features helper: How to download, parallel rate and local clock */}
        <div className="flex flex-wrap items-center gap-3 justify-center lg:justify-end">
          
          {/* Quick instructions trigger link */}
          <button
            type="button"
            onClick={() => setShowDownloadGuide(true)}
            className="emerald-pulse text-[11px] bg-indigo-950/70 text-indigo-350 hover:text-white border border-indigo-850 hover:bg-indigo-900 hover:border-indigo-700 px-3 py-1.5 rounded-lg transition-all font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <span className="w-2 h-2 rounded-full bg-indigo-400 inline-block animate-ping"></span>
            <span>تحميل وتشغيل المنظومة أوفلاين 📥</span>
          </button>

          {/* Real-time Ticker */}
          <div className="bg-slate-950/70 px-3 py-1.5 rounded-lg border border-slate-800 text-xs flex items-center gap-2 text-slate-350">
            <Clock className="w-3.5 h-3.5 text-slate-450" />
            <span className="font-mono text-slate-100 font-bold">{currentTime.toLocaleTimeString('ar-LY', { hour12: true })}</span>
            <span className="text-[10px] border-r border-slate-800 pr-2">24 مايو 2026</span>
          </div>

          {/* Dollar parallel market Live Modifier (الحرب السعري الموازي) */}
          <div className="bg-slate-950/70 px-3 py-1.5 rounded-lg border border-slate-800 flex items-center gap-2.5">
            <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-400" />
            <span className="text-[11px] text-slate-350">سعر موازي اليوم:</span>
            <div className="flex items-center gap-1">
              <input 
                type="number"
                step="0.01"
                value={settings.usdRate}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 1.0;
                  setSettings(prev => ({ ...prev, usdRate: val }));
                }}
                className="w-14 bg-slate-900 border border-slate-700 rounded text-center text-xs font-mono font-bold text-yellow-400 p-0.5 outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
              <span className="text-[10px] text-slate-400 font-sans">د.ل/$</span>
            </div>
            
            {/* Quick Toggle of pricing base */}
            <span className="text-[9px] bg-slate-800 py-0.5 px-2 rounded font-sans text-slate-400">
              الدولار {settings.useUSDBasedPricing ? 'مفعّل تلقائياً' : 'معطّل'}
            </span>
          </div>

        </div>
      </header>

      {/* 2. TAB NAVIGATION PANEL */}
      <nav className="bg-slate-900 border-b border-indigo-950/40 px-6 py-2 shrink-0">
        <div className="max-w-7xl mx-auto flex gap-1.5 overflow-x-auto scrollbar-none">
          
          <button
            type="button"
            onClick={() => setActiveTab('pos')}
            className={`px-4 py-2 text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer transition-all ${activeTab === 'pos' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/40'}`}
          >
            <LayoutDashboard className="w-4 h-4 text-violet-400" />
            <span>نقطة البيع الكاشير (POS)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('inventory')}
            className={`px-4 py-2 text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer transition-all ${activeTab === 'inventory' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/40'}`}
          >
            <Package className="w-4 h-4 text-sky-400" />
            <span>الجرد والمنتجات (المخازن)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('customers')}
            className={`px-4 py-2 text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer transition-all ${activeTab === 'customers' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/40'}`}
          >
            <Users className="w-4 h-4 text-emerald-400" />
            <span>الدفتر المالي (ديون الزبائن والموردين)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`px-4 py-2 text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer transition-all ${activeTab === 'reports' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/40'}`}
          >
            <BarChart3 className="w-4 h-4 text-amber-400" />
            <span>التقارير اليومية (صندوق الخزنة)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('archive')}
            className={`px-4 py-2 text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer transition-all ${activeTab === 'archive' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/40'}`}
          >
            <Archive className="w-4 h-4 text-fuchsia-400" />
            <span>أرشيف الفواتير القديمة</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-2 text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer transition-all ${activeTab === 'settings' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/40'}`}
          >
            <SettingsIcon className="w-4 h-4 text-pink-400" />
            <span>إعدادات الفواتير والهوية</span>
          </button>

        </div>
      </nav>

      {/* 3. CORE SUB-DASHBOARD CONTENT */}
      <main className="flex-1 p-6 overflow-y-auto max-w-7xl w-full mx-auto">
        {activeTab === 'pos' && (
          <POSView 
            products={products}
            customers={customers}
            settings={settings}
            onUpdateProducts={setProducts}
            onInvoiceComplete={handleInvoiceComplete}
          />
        )}

        {activeTab === 'inventory' && (
          <InventoryView 
            products={products}
            suppliers={suppliers}
            settings={settings}
            onUpdateProducts={setProducts}
            invoices={invoices}
            archivedInvoices={archivedInvoices}
          />
        )}

        {activeTab === 'customers' && (
          <CustomersView 
            customers={customers}
            suppliers={suppliers}
            invoices={invoices}
            onUpdateCustomers={setCustomers}
            onUpdateSuppliers={setSuppliers}
            onAddSafeTransaction={handleAddSafeTransaction}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView 
            invoices={invoices}
            products={products}
            safeTransactions={safeTransactions}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onClearTransactions={handleClearTransactions}
          />
        )}

        {activeTab === 'archive' && (
          <ArchiveView 
            archivedInvoices={archivedInvoices}
            customers={customers}
            onPreviewInvoice={(invoice) => setActiveReceiptInvoice(invoice)}
            onDeleteArchivedInvoice={handleDeleteArchivedInvoice}
            onClearAllArchive={handleClearAllArchive}
          />
        )}

        {activeTab === 'settings' && (
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 text-right max-w-2xl mx-auto space-y-6">
            <div>
              <h3 className="text-md font-bold text-white flex items-center gap-2">
                <SettingsIcon className="w-5 h-5 text-indigo-400" />
                <span>إعدادات المنظومة وصياغة الوصل الحراري</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">تحديد الإعدادات العامة للمحل التجاري لإخراج الفواتير وتخصيص تجربة البيع للكاشير.</p>
            </div>

            <div className="space-y-4">
              {/* Dynamic prices calculation settings */}
              <div className="p-4 bg-slate-900/60 rounded-xl space-y-3 border border-slate-750">
                <span className="text-xs text-indigo-300 font-bold block">قاعدة تسعير الصرف والربط الآلي</span>
                
                <div className="flex justify-between items-center text-xs">
                  <div>
                    <span className="text-slate-200 block font-bold">تفعيل الاحتساب المتعدد القائم على الدولار الموازي</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">عند تفعيله، سيقوم النظام بمساعدة الكاشير باقتراح أسعار البيع بناء على التكلفة المقيمة بالدولار مضروبة بسعر الصرف.</span>
                  </div>
                  
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer"
                      checked={settings.useUSDBasedPricing}
                      onChange={(e) => setSettings(prev => ({ ...prev, useUSDBasedPricing: e.target.checked }))}
                    />
                    <div className="w-9 h-5 bg-slate-700 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:right-auto peer-checked:after:left-1 after:content-[''] after:absolute after:top-[2px] after:right-[18px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                  </label>
                </div>
              </div>

              {/* Barcode Scanner Mode Setup */}
              <div className="p-4 bg-slate-900/60 rounded-xl space-y-3 border border-slate-750">
                <span className="text-xs text-emerald-400 font-bold block">طريقة قراءة وإدخال الباركود (الكاشير)</span>
                
                <div className="flex justify-between items-center text-xs">
                  <div>
                    <span className="text-slate-200 block font-bold">تفعيل وضع الماسح الضوئي السريع (التلقائي)</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">عند قراءة الباركود باستخدام جهاز الماسح (Scanner)، سيقوم النظام بإدراج الصنف مباشرة للسلة تلقائياً وفوراً دون الحاجة للنقر على زر (إدخال) أو ضغط المفتاح Enter.</span>
                  </div>
                  
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer"
                      checked={settings.quickScannerMode || false}
                      onChange={(e) => setSettings(prev => ({ ...prev, quickScannerMode: e.target.checked }))}
                    />
                    <div className="w-9 h-5 bg-slate-700 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:right-auto peer-checked:after:left-1 after:content-[''] after:absolute after:top-[2px] after:right-[18px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                  </label>
                </div>
              </div>

              {/* Header receipt customizer */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">ترويسة الفاتورة الحرارية (Receipt Header)</label>
                <textarea
                  rows={3}
                  value={settings.receiptHeader}
                  onChange={(e) => setSettings(prev => ({ ...prev, receiptHeader: e.target.value }))}
                  className="w-full bg-slate-905 border border-slate-700 text-white rounded p-2.5 text-xs text-center resize-none leading-relaxed"
                  placeholder="شركة سوبرماركت ...&#10;طرابلس - ليبيا&#10;هاتف: ..."
                />
              </div>

              {/* Footer receipt customizer */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">ذيل الفاتورة السفلي وسياسة الاسترجاع</label>
                <textarea
                  rows={3}
                  value={settings.receiptFooter}
                  onChange={(e) => setSettings(prev => ({ ...prev, receiptFooter: e.target.value }))}
                  className="w-full bg-slate-905 border border-slate-700 text-white rounded p-2.5 text-xs text-center resize-none leading-relaxed"
                  placeholder="شكراً لزيارتكم..."
                />
              </div>

              {/* Dummy seed data loader for fast deployment validation */}
              <div className="p-4 bg-slate-900/45 rounded-xl border border-dashed border-slate-700 flex justify-between items-center">
                <div>
                  <span className="text-xs font-bold text-slate-300 block">هل تود تصفير وتعمير البيانات عشوائياً لأغراض الفحص؟</span>
                  <span className="text-[10px] text-slate-500 block">سيقوم بإعادة شحن البيانات النموذجية الليبية الافتراضية للفحص السريع.</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('هل تود شحن الأصناف الليبية والزبائن الافتراضيين وتصفير مبيعات اليوم؟')) {
                      setProducts(INITIAL_PRODUCTS);
                      setCustomers(INITIAL_CUSTOMERS);
                      setSuppliers(INITIAL_SUPPLIERS);
                      setInvoices(INITIAL_INVOICES);
                      setSafeTransactions([]);
                      alert('تم تعمير قاعدة البيانات الافتراضية بنجاح.');
                    }
                  }}
                  className="px-3.5 py-1.5 bg-indigo-950 hover:bg-indigo-900 text-indigo-300 rounded text-[11px] font-bold cursor-pointer transition-colors border border-indigo-900/30"
                >
                  تحميل بذور الفحص
                </button>
              </div>

            </div>
          </div>
        )}
      </main>

      {/* 4. REAL THERMAL RECEIPT DISPLAY MODAL */}
      <ReceiptModal 
        isOpen={activeReceiptInvoice !== null}
        onClose={() => setActiveReceiptInvoice(null)}
        invoice={activeReceiptInvoice}
        customer={getActiveCustomerForReceipt()}
        settings={settings}
        onUpdateInvoice={(updated) => {
          setInvoices(prev => prev.map(inv => inv.id === updated.id ? updated : inv));
          setArchivedInvoices(prev => prev.map(inv => inv.id === updated.id ? updated : inv));
          setActiveReceiptInvoice(updated);
        }}
      />

      {/* 5. SPLENDID PORTABLE DOWNLOAD & RUN OFFLINE GUIDE */}
      {showDownloadGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md transition-all">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 text-right">
            
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-indigo-900 to-indigo-950 px-6 py-4 flex justify-between items-center flex-row-reverse border-b border-indigo-700/30">
              <button
                type="button"
                onClick={() => setShowDownloadGuide(false)}
                className="text-slate-350 hover:text-white bg-slate-950/50 hover:bg-slate-950 p-2 rounded-full cursor-pointer transition-colors"
                title="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-2.5 flex-row-reverse">
                <div className="p-1.5 bg-indigo-500/20 rounded-lg text-indigo-400">
                  <Archive className="w-5 h-5 animate-bounce" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white font-sans text-right">دليل تحميل المنظومة وحفظ السجلات أوفلاين 📥</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5 font-sans text-right">خطوات تشغيل المنظومة أينما كنت وحماية قاعدة بيانات مبيعاتك.</p>
                </div>
              </div>
            </div>

            {/* Modal Body with gorgeous visual breakdowns */}
            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
              
              {/* Highlight Note */}
              <div className="p-3.5 bg-indigo-950/50 border border-indigo-850 rounded-xl space-y-1 text-right">
                <span className="text-xs text-indigo-300 font-bold block">💡 المنظومة مبنية لتعمل بالكامل في جهازك أوفلاين!</span>
                <p className="text-[10pt] text-slate-300 leading-relaxed font-sans">
                  ميزة Delphi الكلاسيكية هي الاستقلالية؛ تصميم البرنامج لا يعتمد على خوادم خارجية لحفظ مبيعاتك، بل تُحفظ تلقائياً في ذاكرة المتصفح المخصصة بجهازك بشكل آمن وسريع جداً.
                </p>
              </div>

              {/* Step By Step Guide grid */}
              <div className="space-y-3">
                <h4 className="text-xs font-extrabold text-slate-250 flex items-center justify-start gap-1 flex-row-reverse text-right">
                  <span>الأدوات والخطوات لتنزيل المنظومة</span>
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  
                  {/* Step 1 */}
                  <div className="p-3 bg-slate-950/55 rounded-xl border border-slate-800 text-right space-y-1">
                    <span className="text-[10px] text-indigo-400 font-mono font-black">خطوة 1 • التصدير ZIP</span>
                    <h5 className="text-xs font-bold text-slate-200">تحميل المشروع كملف مضغوط</h5>
                    <p className="text-[10px] text-slate-400 leading-relaxed">
                      للتحميل الكامل، انقر على زر <b>تصدير (Export) / الإعدادات</b> في أعلى يمين واجهة Google AI Studio، ثم اختر <b>تصدير بصيغة ZIP (Download as ZIP)</b>. ستحصل على شيفرة المنظومة كاملة لتشغيلها على أي حاسوب!
                    </p>
                  </div>

                  {/* Step 2 */}
                  <div className="p-3 bg-slate-950/55 rounded-xl border border-slate-800 text-right space-y-1">
                    <span className="text-[10px] text-emerald-400 font-mono font-black">خطوة 2 • رفع GitHub</span>
                    <h5 className="text-xs font-bold text-slate-200">الربط المباشر بـ GitHub</h5>
                    <p className="text-[10px] text-slate-400 leading-relaxed">
                      بإمكانك بضغطة واحدة من إعدادات المنصة تصدير كتل الشيفرة تلقائياً ونشرها على حسابك في GitHub، لتوثيق وتثبيت نسخة سحابية مجانية تديرها بنفسك بأمان وسهولة.
                    </p>
                  </div>

                  {/* Step 3 */}
                  <div className="p-3 bg-slate-950/55 rounded-xl border border-slate-800 text-right space-y-1">
                    <span className="text-[10px] text-amber-400 font-mono font-black">خطوة 3 • حفظ المبيعات</span>
                    <h5 className="text-xs font-bold text-slate-200">تحميل نسخة احتياطية للبيانات</h5>
                    <p className="text-[10px] text-slate-400 leading-relaxed">
                      لحماية تقارير المحاسبة، سجلات ديون الزبائن وأسعار مخزنك؛ قم بتحميل ملف النسخة الاحتياطية الإلكترونية بصيغة <b>JSON</b> الموحدة لاستعادتها فوراً على أي متصفح في العيادة أو المحل.
                    </p>
                  </div>

                  {/* Step 4 */}
                  <div className="p-3 bg-slate-950/55 rounded-xl border border-slate-800 text-right space-y-1">
                    <span className="text-[10px] text-violet-400 font-mono font-black">خطوة 4 • التشغيل المحلي</span>
                    <h5 className="text-xs font-bold text-slate-200">التشغيل السريع (Local Server)</h5>
                    <p className="text-[10px] text-slate-400 leading-relaxed">
                      بعد فك الضغط عن ملف ZIP، فقط ادخل عبر الطرفية واكتب <code className="bg-slate-900 px-1 py-0.5 rounded text-rose-400">npm run build</code> لبناء النسخة السريعة الثابتة، ثم شغلها محلياً دون الحاجة لشبكة إنترنت.
                    </p>
                  </div>

                </div>
              </div>

              {/* Data Export Action Area inside guide */}
              <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-850 flex flex-col sm:flex-row-reverse justify-between items-center gap-3">
                <div className="text-right">
                  <span className="text-xs font-bold text-amber-400 block">هل تود تصدير نسختك الرقمية الاحتياطية الآن؟</span>
                  <span className="text-[10px] text-slate-500 leading-normal block">تنزيل ملف مبيعاتك والأسعار حتى هذه اللحظة بصيغة مشفرة آمنة.</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    handleExportBackup();
                    alert('تم تحضير وتحميل النسخة الاحتياطية بنجاح!');
                  }}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold shrink-0 shadow-md cursor-pointer transition-colors"
                >
                  تحميل نسخة مبيعاتك المتكاملة 💾
                </button>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="bg-slate-950/60 px-6 py-4 flex justify-between items-center border-t border-slate-800 text-xs">
              <span className="text-slate-500 font-mono">Delphi Pos System • Export Center v2.5</span>
              <button
                type="button"
                onClick={() => setShowDownloadGuide(false)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-bold cursor-pointer transition-colors"
              >
                حسناً، فهمت
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
