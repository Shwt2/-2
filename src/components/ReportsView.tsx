import React, { useState, useRef } from 'react';
import { Invoice, Product, SafeTransaction, PaymentMethod } from '../types';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { BarChart2, TrendingUp, Download, Upload, Landmark, FileSpreadsheet, PieChart, ShieldCheck, History, RefreshCw, Trash2, ArrowBigDownDash, Database, Calendar, Activity, Award } from 'lucide-react';

interface ReportsViewProps {
  invoices: Invoice[];
  products: Product[];
  safeTransactions: SafeTransaction[];
  onImportBackup: (importedData: any) => void;
  onClearTransactions: () => void;
  onExportBackup: () => void;
}

export default function ReportsView({ 
  invoices, 
  products, 
  safeTransactions, 
  onImportBackup, 
  onClearTransactions,
  onExportBackup
}: ReportsViewProps) {
  const [activeReportTab, setActiveReportTab] = useState<'sales' | 'safe' | 'backup'>('sales');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Financial calculations
  const totalSalesVolumeLYD = invoices.reduce((sum, inv) => sum + inv.totalLYD, 0);
  
  // Real Cost of Goods Sold & Real Net Profit!
  const totalCostOfGoodsSold = invoices.reduce((sum, inv) => {
    return sum + inv.items.reduce((itemSum, item) => itemSum + (item.cost * item.quantity), 0);
  }, 0);

  const netProfitLYD = totalSalesVolumeLYD - totalCostOfGoodsSold;

  // KPIs Calculations
  const dailySalesMap: Record<string, number> = {};
  invoices.forEach(inv => {
    // Format to simple readable Arabic date
    const dateStr = new Date(inv.date).toLocaleDateString('ar-LY', { weekday: 'long', day: 'numeric', month: 'short' });
    dailySalesMap[dateStr] = (dailySalesMap[dateStr] || 0) + inv.totalLYD;
  });

  let bestSellingDay = "لا يوجد مبيعات بعد";
  let bestSellingAmount = 0;
  Object.entries(dailySalesMap).forEach(([day, amount]) => {
    if (amount > bestSellingAmount) {
      bestSellingAmount = amount;
      bestSellingDay = day;
    }
  });

  const averageInvoiceValue = invoices.length > 0 ? (totalSalesVolumeLYD / invoices.length) : 0;
  const profitMarginPercent = totalSalesVolumeLYD > 0 ? (netProfitLYD / totalSalesVolumeLYD) * 100 : 0;

  // Breakdown by cash vs electronic channels
  const paymentBreakdown = invoices.reduce((acc, inv) => {
    acc[inv.paymentMethod] = (acc[inv.paymentMethod] || 0) + inv.totalLYD;
    return acc;
  }, {} as Record<PaymentMethod, number>);

  // Calculation of active safe deposit (الصندوق ومتحصلات الخزنة الحالية)
  // Cash safe balance = (Cash sales) + (Repayment Cash in) - (Pay Supplier Out)
  const safeCashInSales = invoices.filter(i => i.paymentMethod === 'cash').reduce((sum, i) => sum + i.totalLYD, 0);
  
  const totalSafeCashInFromRepayments = safeTransactions
    .filter(t => t.type === 'in' && t.method === 'cash')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalSafeCashOut = safeTransactions
    .filter(t => t.type === 'out' && t.method === 'cash')
    .reduce((sum, t) => sum + t.amount, 0);

  const netCashSafeBalance = safeCashInSales + totalSafeCashInFromRepayments - totalSafeCashOut;

  // Most sold products list
  const productSalesMap: Record<string, { name: string; quantity: number; revenue: number }> = {};
  invoices.forEach(inv => {
    inv.items.forEach(item => {
      if (!productSalesMap[item.productId]) {
        productSalesMap[item.productId] = { name: item.name, quantity: 0, revenue: 0 };
      }
      productSalesMap[item.productId].quantity += item.quantity;
      productSalesMap[item.productId].revenue += item.quantity * item.price;
    });
  });

  const topSoldProducts = Object.values(productSalesMap)
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);

  // Recharts representation formatted data from invoices
  const chartData = invoices.map(inv => ({
    time: new Date(inv.date).toLocaleTimeString('ar-LY', { hour: '2-digit', minute: '2-digit' }),
    sales: inv.totalLYD,
    profit: inv.totalLYD - inv.items.reduce((sum, item) => sum + (item.cost * item.quantity), 0)
  }));

  // Handle DB JSON file upload import
  const handleJSONImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        
        // Basic schema checks
        if (!json.products || !json.customers || !json.suppliers || !json.invoices) {
          alert('الملف المختار غير صالح أو لا يحتوي على كتل معلومات منظومة دلفي الليبية!');
          return;
        }

        if (confirm('تنبيه: استيراد النسخة سيؤدي إلى استبدال البيانات الحالية بشكل دائم وتحديث قاعدة البيانات. هل تود المتابعة؟')) {
          onImportBackup(json);
          alert('تم استيراد قاعدة البيانات بنجاح وتحديث كافة الجداول للزبائن ومخزن البيع.');
        }
      } catch (err) {
        alert('حدث خطأ أثناء فك تشفير وفحص ملف الـ JSON المختار.');
      }
    };
    reader.readAsText(file);
  };

  const getMethodBadgeClass = (method: string) => {
    switch (method) {
      case 'cash': return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
      case 'mobicash': return 'bg-sky-500/10 text-sky-400 border border-sky-500/20';
      case 'sadad': return 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
      case 'tadawul': return 'bg-purple-500/10 text-purple-400 border border-purple-500/20';
      case 'cheque': return 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20';
      case 'debt': return 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
      default: return 'bg-slate-700 text-slate-300';
    }
  };

  const getMethodLabel = (method: string) => {
    switch (method) {
      case 'cash': return 'نقداً (كاش)';
      case 'mobicash': return 'موبي كاش';
      case 'sadad': return 'سداد';
      case 'tadawul': return 'تداول';
      case 'cheque': return 'صك مصدق';
      case 'debt': return 'آجل بالدين';
      default: return method;
    }
  };

  return (
    <div className="space-y-6 text-right font-sans" dir="rtl">
      
      {/* Tab controls */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-2 flex gap-2">
        <button
          type="button"
          onClick={() => setActiveReportTab('sales')}
          className={`flex-1 py-2.5 rounded-lg text-xs font-bold cursor-pointer transition-all flex justify-center items-center gap-2 ${activeReportTab === 'sales' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white bg-slate-900/40 hover:bg-slate-750'}`}
        >
          <BarChart2 className="w-4 h-4" />
          <span>المبيعات وصافي الكسب الأرباح</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveReportTab('safe')}
          className={`flex-1 py-2.5 rounded-lg text-xs font-bold cursor-pointer transition-all flex justify-center items-center gap-2 ${activeReportTab === 'safe' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white bg-slate-900/40 hover:bg-slate-750'}`}
        >
          <Landmark className="w-4 h-4" />
          <span>حركات الخزينة المتبقية (الصندوق)</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveReportTab('backup')}
          className={`flex-1 py-2.5 rounded-lg text-xs font-bold cursor-pointer transition-all flex justify-center items-center gap-2 ${activeReportTab === 'backup' ? 'bg-indigo-660 text-white shadow-sm' : 'text-slate-400 hover:text-white bg-slate-900/40 hover:bg-slate-750'}`}
        >
          <Database className="w-4 h-4" />
          <span>النسخ الاحتياطي وصيانة البيانات</span>
        </button>
      </div>

      {activeReportTab === 'sales' && (
        <>
          {/* Sells top widgets */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-850 p-5 rounded-2xl border border-slate-700/80">
              <span className="text-xs text-slate-400 block font-bold font-sans">مجموع حجم المبيعات الإجمالي (درج الكاشير)</span>
              <span className="text-2xl font-black font-mono text-white block mt-1">{totalSalesVolumeLYD.toFixed(2)} د.ل</span>
              <p className="text-[10px] text-slate-500 mt-1 font-sans">عدد الفواتير الصادرة والمقيدة: {invoices.length} فواتير</p>
            </div>

            <div className="bg-slate-850 p-5 rounded-2xl border border-slate-700/80">
              <span className="text-xs text-slate-400 block font-bold font-sans">تكلفة السلع والمخزون المباع</span>
              <span className="text-2xl font-black font-mono text-slate-400 block mt-1">{totalCostOfGoodsSold.toFixed(2)} د.ل</span>
              <p className="text-[10px] text-slate-500 mt-1">تقتطع مباشرة لتفادي خلط قيمة رأس المال بالأرباح</p>
            </div>

            <div className="bg-slate-850 p-5 rounded-2xl border border-slate-705">
              <span className="text-xs text-emerald-400 block font-bold font-sans flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-500" />
                <span>صافي الأرباح الفعلية القابلة للسحب</span>
              </span>
              <span className="text-2xl font-black font-mono text-emerald-450 block mt-1">{netProfitLYD.toFixed(2)} د.ل</span>
              <p className="text-[10px] text-slate-500 mt-1">هامش ربح حقيقي استناداً على تكلفة الشراء</p>
            </div>
          </div>

          {/* Performance KPIs Section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Best Selling Day Card */}
            <div className="bg-slate-850 p-5 rounded-2xl border border-indigo-950/40 shadow-md relative overflow-hidden transition-all hover:border-indigo-500/20">
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none"></div>
              <div className="flex justify-between items-start flex-row-reverse">
                <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl shrink-0">
                  <Calendar className="w-4 h-4" />
                </div>
                <div className="min-w-0 pr-2">
                  <span className="text-[11px] text-slate-400 block font-bold font-sans">اليوم الأكثر مبيعاً</span>
                  <span className="text-sm font-black text-white block mt-1 leading-snug truncate font-sans">
                    {bestSellingDay}
                  </span>
                  <span className="text-[11px] font-mono text-indigo-300 block mt-0.5 font-bold">
                    صافي مبيعاته: {bestSellingAmount.toFixed(2)} د.ل
                  </span>
                </div>
              </div>
              {/* Graphical mini indicator */}
              <div className="mt-4 pt-3 border-t border-slate-800/40">
                <div className="flex justify-between text-[10px] text-slate-500 mb-1 flex-row-reverse">
                  <span>أعلى أداء يومي</span>
                  <span>حالة الإقبال</span>
                </div>
                <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                  <div 
                    className="bg-indigo-500 h-1.5 rounded-full transition-all duration-500" 
                    style={{ width: invoices.length > 0 ? '100%' : '0%' }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Average Invoice Value Card */}
            <div className="bg-slate-850 p-5 rounded-2xl border border-emerald-950/40 shadow-md relative overflow-hidden transition-all hover:border-emerald-500/20">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none"></div>
              <div className="flex justify-between items-start flex-row-reverse">
                <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl shrink-0">
                  <Activity className="w-4 h-4" />
                </div>
                <div className="min-w-0 pr-2">
                  <span className="text-[11px] text-slate-400 block font-bold font-sans">متوسط قيمة الفاتورة</span>
                  <span className="text-xl font-black font-mono text-emerald-400 block mt-1">
                    {averageInvoiceValue.toFixed(2)} <span className="text-xs font-sans text-slate-400">د.ل</span>
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    معدل السلة لكل زبون فريد
                  </span>
                </div>
              </div>
              {/* Graphical progress representing healthy basket range */}
              <div className="mt-4 pt-3 border-t border-slate-800/40">
                <div className="flex justify-between text-[10px] text-slate-500 mb-1 flex-row-reverse">
                  <span>سلة المشتريات</span>
                  <span className="text-emerald-500 font-bold">متوسط مستقر</span>
                </div>
                <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                  <div 
                    className="bg-emerald-500 h-1.5 rounded-full transition-all duration-500" 
                    style={{ width: `${Math.min(100, Math.max(10, averageInvoiceValue > 0 ? (averageInvoiceValue / 150) * 100 : 0))}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Profit Margin Performance KPIs Card */}
            <div className="bg-slate-850 p-5 rounded-2xl border border-amber-955/45 shadow-md relative overflow-hidden transition-all hover:border-amber-500/20">
              <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl pointer-events-none"></div>
              <div className="flex justify-between items-start flex-row-reverse">
                <div className="p-2 bg-amber-500/10 text-amber-500 rounded-xl shrink-0">
                  <Award className="w-4 h-4" />
                </div>
                <div className="min-w-0 pr-2">
                  <span className="text-[11px] text-slate-400 block font-bold font-sans">هامش الربحية الإجمالي</span>
                  <span className="text-xl font-black font-mono text-amber-400 block mt-1">
                    {profitMarginPercent.toFixed(1)}%
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    معدل كفاءة جني عوائد البيع
                  </span>
                </div>
              </div>
              {/* Graphical visual representation */}
              <div className="mt-4 pt-3 border-t border-slate-800/40">
                <div className="flex justify-between text-[10px] text-slate-500 mb-1 flex-row-reverse">
                  <span>ربح رأس المال</span>
                  <span className="text-amber-500 font-bold">نشط</span>
                </div>
                <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                  <div 
                    className="bg-amber-500 h-1.5 rounded-full transition-all duration-500" 
                    style={{ width: `${Math.min(100, Math.max(10, profitMarginPercent))}%` }}
                  ></div>
                </div>
              </div>
            </div>

          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Sales Chart using recharts */}
            <div className="lg:col-span-2 bg-slate-800 border border-slate-700 p-5 rounded-2xl">
              <h3 className="text-xs font-bold text-slate-250 mb-3 font-sans">المخطط البياني لحركة المبيعات وصافي الكسب اليومي</h3>
              <div className="h-64 font-mono text-xs">
                {chartData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-slate-500">لا يوجد بيانات مبيعات كافية اليوم للمخطط</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="time" stroke="#94a3b8" />
                      <YAxis stroke="#94a3b8" />
                      <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px' }} />
                      <Area type="monotone" dataKey="sales" name="المبيع" stroke="#4f46e5" fillOpacity={1} fill="url(#colorSales)" />
                      <Area type="monotone" dataKey="profit" name="الربح" stroke="#10b981" fillOpacity={1} fill="url(#colorProfit)" />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Split statistics details */}
            <div className="bg-slate-800 border border-slate-700 p-5 rounded-2xl flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-250 mb-4 flex items-center gap-1">
                  <PieChart className="w-4 h-4 text-purple-400" />
                  <span>تحصيل قنوات الدفع الليبية</span>
                </h3>

                <div className="space-y-3 font-sans">
                  <div className="flex justify-between items-center bg-slate-900/50 p-2.5 rounded-lg">
                    <span className="text-xs text-slate-300">نقدي كاش (درج الصندوق)</span>
                    <span className="font-mono font-bold text-emerald-400">{(paymentBreakdown.cash || 0).toFixed(2)} د.ل</span>
                  </div>
                  <div className="flex justify-between items-center bg-slate-900/50 p-2.5 rounded-lg">
                    <span className="text-xs text-slate-350">موبي كاش (MobiCash)</span>
                    <span className="font-mono font-bold text-indigo-350">{(paymentBreakdown.mobicash || 0).toFixed(2)} د.ل</span>
                  </div>
                  <div className="flex justify-between items-center bg-slate-900/50 p-2.5 rounded-lg">
                    <span className="text-xs text-slate-350">سداد للاستثمار الشامل</span>
                    <span className="font-mono font-bold text-yellow-500">{(paymentBreakdown.sadad || 0).toFixed(2)} د.ل</span>
                  </div>
                  <div className="flex justify-between items-center bg-slate-900/50 p-2.5 rounded-lg">
                    <span className="text-xs text-slate-350 font-mono">تداول (تداول) وعمولات</span>
                    <span className="font-mono font-bold text-emerald-450">{(paymentBreakdown.tadawul || 0).toFixed(2)} د.ل</span>
                  </div>
                  <div className="flex justify-between items-center bg-slate-900/50 p-2.5 rounded-lg">
                    <span className="text-xs text-slate-350">مصدقة وآجلة بالدين</span>
                    <span className="font-mono font-bold text-rose-450">{(paymentBreakdown.cheque || 0 + paymentBreakdown.debt || 0).toFixed(2)} د.ل</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Top Products section */}
          <div className="bg-slate-800 border border-slate-700 p-5 rounded-2xl">
            <h3 className="text-xs font-bold text-slate-250 mb-4 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-indigo-400" />
              <span>المنتجات الأكثر مبيعاً ورواجاً في المحل</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {topSoldProducts.length === 0 ? (
                <div className="col-span-full py-8 text-center text-slate-500">لم يسجل بيع أي صنف من السلة بعد</div>
              ) : (
                topSoldProducts.map((p, idx) => (
                  <div key={idx} className="bg-slate-900/40 border border-slate-750 p-4 rounded-xl flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] text-slate-500 block">مرتبة #{idx + 1}</span>
                      <h4 className="text-xs font-bold text-white mt-1 leading-tight line-clamp-2">{p.name}</h4>
                    </div>
                    <div className="mt-3 pt-2 border-t border-slate-800 flex justify-between items-baseline text-xs font-mono">
                      <span className="text-[10px] text-slate-400 font-sans">مباع: </span>
                      <span className="text-emerald-400 font-bold">{p.quantity} قطع</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}

      {activeReportTab === 'safe' && (
        <div className="bg-slate-800 border border-slate-700 p-5 rounded-2xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 pb-4">
            <div>
              <h3 className="text-md font-bold text-white">درج وسيولة الصندوق (النقد الكاش الفعلي)</h3>
              <p className="text-xs text-slate-450 mt-1 font-sans">قيمة السيولة الواجب تواجدها عيناً داخل درج المنضدة</p>
            </div>
            
            <div className="bg-slate-900 border border-emerald-500/20 rounded-xl px-5 py-2.5 text-left shadow-inner">
              <span className="text-[10px] text-slate-450 font-sans">رصيد الصندوق الدفتري الكاش:</span>
              <div className="text-xl font-bold font-mono text-emerald-400 mt-1">{netCashSafeBalance.toFixed(2)} د.ل</div>
            </div>
          </div>

          {/* Transaction history */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-slate-250 flex items-center gap-1.5">
              <History className="w-4 h-4 text-emerald-500" />
              <span>سجل الخزانة والقبض والصرف اليومي</span>
            </h4>

            <div className="overflow-x-auto border border-slate-705 rounded-lg bg-slate-900/40">
              <table className="w-full text-right text-xs text-slate-200">
                <thead className="bg-slate-850 text-[10px] text-slate-450 font-bold">
                  <tr className="border-b border-slate-755">
                    <th className="p-3">التاريخ والوقت</th>
                    <th className="p-3 text-center">النوع</th>
                    <th className="p-3 text-center">بوابة السداد</th>
                    <th className="p-3">تفاصيل الإيصال المعاملة</th>
                    <th className="p-3 text-left">المبلغ كلياً</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {/* Pull safe records representing each transaction */}
                  {/* Let's merge both real invoices + custom transactions to form a complete log! */}
                  {(() => {
                    const invoiceLogs = invoices.map(i => ({
                      id: i.id,
                      date: i.date,
                      type: 'in',
                      amount: i.totalLYD,
                      method: i.paymentMethod,
                      description: `فاتورة بيع رقمية صادرة رقم [ ${i.invoiceNumber} ]`
                    }));

                    const allLogs = [...invoiceLogs, ...safeTransactions].sort((a, b) => 
                      new Date(b.date).getTime() - new Date(a.date).getTime()
                    );

                    if (allLogs.length === 0) {
                      return (
                        <tr>
                          <td colSpan={5} className="p-6 text-center text-slate-500">درج الصندوق فارغ كلياً حالياً</td>
                        </tr>
                      );
                    }

                    return allLogs.map(log => (
                      <tr key={log.id} className="hover:bg-slate-850/30">
                        <td className="p-3 text-[10px] text-slate-400 font-mono">
                          {new Date(log.date).toLocaleString('ar-LY')}
                        </td>
                        <td className="p-3 text-center">
                          {log.type === 'in' ? (
                            <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/15 px-1.5 py-0.5 rounded font-bold">
                              إيراد وداخل (+)
                            </span>
                          ) : (
                            <span className="text-[9px] bg-red-500/10 text-red-400 border border-red-500/15 px-1.5 py-0.5 rounded font-bold">
                              صرف وخارج (-)
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          <span className={`text-[10px] px-2 py-0.5 rounded ${getMethodBadgeClass(log.method)}`}>
                            {getMethodLabel(log.method)}
                          </span>
                        </td>
                        <td className="p-3 font-medium text-slate-300">{log.description}</td>
                        <td className={`p-3 text-left font-mono font-bold ${log.type === 'in' ? 'text-emerald-400' : 'text-rose-450'}`}>
                          {log.type === 'in' ? '+' : '-'}{log.amount.toFixed(2)} د.ل
                        </td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>

            {/* Clear transactions database triggers */}
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  if (confirm('هل أنت متأكد من تصفير كافة المعاملات والمحفوظات السابقة وتأكيد إغلاق اليومية الحالية؟')) {
                    onClearTransactions();
                  }
                }}
                className="px-3 py-1.5 text-xs text-rose-400 hover:text-white bg-rose-950/20 hover:bg-rose-900 border border-rose-900/30 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>ترحيل وإغلاق يومية الصندوق</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {activeReportTab === 'backup' && (
        <div className="bg-slate-800 border border-slate-700 p-5 rounded-2xl space-y-6">
          <div>
            <h3 className="text-md font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-400" />
              <span>تأمين قاعدة بيانات المنظومة محلياً وسحابياً</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1 font-sans">
              لحماية تجارتك من انقطاع المحطات والكهرباء المفاجئ، توفر المنظومة نسخاً كاملاً بنقرة زر يمكنك تحميله بملف واحد وإعادة ترجيعه بأي وقت على أي جهاز آخر.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
            
            {/* Download Export module */}
            <div className="bg-slate-900/60 border border-slate-705 p-6 rounded-xl flex flex-col justify-between space-y-4">
              <div className="space-y-1.5">
                <span className="text-xs text-slate-450 font-bold block">تصدير قاعدة البيانات الحالية</span>
                <p className="text-[11px] text-slate-400">يقوم بتجميع كافة المنتجات، باركودات الجرد، كشوفات ديون الزبائن والآجل وسجل المبيعات بملف بصيغة JSON.</p>
              </div>

              <button
                type="button"
                onClick={onExportBackup}
                className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg flex items-center justify-center gap-2 font-bold text-xs cursor-pointer transition-all shadow"
              >
                <Download className="w-4.5 h-4.5" />
                <span>تنزيل ملف النسخة الاحتياطية JSON</span>
              </button>
            </div>

            {/* Upload Import module */}
            <div className="bg-slate-900/60 border border-slate-705 p-6 rounded-xl flex flex-col justify-between space-y-4">
              <div className="space-y-1.5">
                <span className="text-xs text-slate-450 font-bold block">استرجاع نسخة احتياطية سابقة</span>
                <p className="text-[11px] text-slate-400">اختر ملف نسخة احتياطية من جهازك لاستعادة كافة بيانات المنظومة في ثوانٍ معدودة.</p>
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleJSONImport}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-3 px-4 bg-slate-700 hover:bg-slate-650 text-slate-200 rounded-lg flex items-center justify-center gap-2 font-bold text-xs cursor-pointer transition-all border border-slate-600"
                >
                  <Upload className="w-4.5 h-4.5" />
                  <span>تصفيد ملف نسخة دلفي السابقة</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
