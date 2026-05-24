import React, { useState } from 'react';
import { Invoice, Customer, PaymentMethod } from '../types';
import { 
  Search, 
  Trash2, 
  Printer, 
  Calendar, 
  FileText, 
  TrendingUp, 
  Coins, 
  DollarSign, 
  ChevronLeft, 
  Receipt, 
  Tag, 
  Clock, 
  X,
  RefreshCw
} from 'lucide-react';

interface ArchiveViewProps {
  archivedInvoices: Invoice[];
  customers: Customer[];
  onPreviewInvoice: (invoice: Invoice) => void;
  onDeleteArchivedInvoice: (id: string) => void;
  onClearAllArchive: () => void;
}

export default function ArchiveView({ 
  archivedInvoices, 
  customers, 
  onPreviewInvoice, 
  onDeleteArchivedInvoice, 
  onClearAllArchive 
}: ArchiveViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week' | 'month' | 'older'>('all');

  // Helper payment naming mapping
  const getMethodLabel = (method: PaymentMethod): string => {
    switch (method) {
      case 'cash': return 'نقدي (كاش)';
      case 'mobicash': return 'موبي كاش';
      case 'sadad': return 'سداد';
      case 'tadawul': return 'تداول';
      case 'cheque': return 'صك مصدق';
      case 'debt': return 'بالآجل (دين)';
      default: return method;
    }
  };

  const getMethodColor = (method: PaymentMethod): string => {
    switch (method) {
      case 'cash': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
      case 'mobicash': return 'text-sky-400 bg-sky-500/10 border-sky-500/20';
      case 'sadad': return 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20';
      case 'tadawul': return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
      case 'cheque': return 'text-purple-400 bg-purple-500/10 border-purple-500/20';
      case 'debt': return 'text-rose-400 bg-rose-500/10 border-rose-500/20';
      default: return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
    }
  };

  const getCustomerName = (customerId?: string): string => {
    if (!customerId) return 'زبون كاشير عام';
    const c = customers.find(cust => cust.id === customerId);
    return c ? c.name : 'زبون غير مسجل';
  };

  // Date boundaries helpers
  const filterByDate = (dateStr: string, option: typeof dateFilter): boolean => {
    if (option === 'all') return true;
    const date = new Date(dateStr);
    const now = new Date();
    
    // Set to start of today
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(startOfToday.getTime() - 7 * 24 * 3600 * 1000);
    const startOfMonth = new Date(startOfToday.getTime() - 30 * 24 * 3600 * 1000);

    if (option === 'today') {
      return date >= startOfToday;
    } else if (option === 'week') {
      return date >= startOfWeek;
    } else if (option === 'month') {
      return date >= startOfMonth;
    } else if (option === 'older') {
      return date < startOfMonth;
    }
    return true;
  };

  // Run dynamic search and filters on archived list
  const filteredInvoices = archivedInvoices.filter(inv => {
    // 1. Text Search matches
    const searchLower = searchTerm.trim().toLowerCase();
    const customerName = getCustomerName(inv.customerId).toLowerCase();
    const invoiceNum = inv.invoiceNumber.toLowerCase();
    const itemsMatch = inv.items.some(it => it.name.toLowerCase().includes(searchLower));
    
    const textMatches = !searchTerm.trim() || 
      invoiceNum.includes(searchLower) || 
      customerName.includes(searchLower) || 
      itemsMatch || 
      inv.totalLYD.toString().includes(searchLower);

    // 2. Method Filter Matches
    const methodMatches = selectedMethod === 'all' || inv.paymentMethod === selectedMethod;

    // 3. Date matches
    const dateMatches = filterByDate(inv.date, dateFilter);

    return textMatches && methodMatches && dateMatches;
  });

  // Analytics helper metrics
  const totalAmountLYD = filteredInvoices.reduce((sum, inv) => sum + inv.totalLYD, 0);
  const totalAmountUSD = filteredInvoices.reduce((sum, inv) => sum + inv.totalUSD, 0);
  const totalItemsCount = filteredInvoices.reduce((sum, inv) => sum + inv.items.reduce((s, i) => s + i.quantity, 0), 0);

  return (
    <div className="space-y-6">
      
      {/* Overview stats layout */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        
        {/* Total revenue archived */}
        <div className="bg-slate-800/80 border border-slate-700 p-4 rounded-xl flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[10px] text-slate-400 block font-normal font-sans">إجمالي المبيعات المؤرشفة</span>
            <span className="text-md font-black font-mono text-emerald-400 mt-1 block">
              {totalAmountLYD.toFixed(2)} د.ل
            </span>
            <span className="text-[9px] text-slate-500 mt-0.5 block font-mono">حسب خيارات التصفية النشطة</span>
          </div>
          <div className="p-3 bg-emerald-500/10 rounded-lg text-emerald-400">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {/* Total USD Valuation based on archive */}
        <div className="bg-slate-800/80 border border-slate-700 p-4 rounded-xl flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[10px] text-slate-400 block font-normal font-sans">التقييم التقريبي بالدولار الموازي</span>
            <span className="text-md font-black font-mono text-yellow-500 mt-1 block">
              ${totalAmountUSD.toFixed(2)}
            </span>
            <span className="text-[9px] text-slate-500 mt-0.5 block font-mono">بسعر الصرف المسجل حينها</span>
          </div>
          <div className="p-3 bg-yellow-500/10 rounded-lg text-yellow-500">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        {/* Count of sales */}
        <div className="bg-slate-800/80 border border-slate-700 p-4 rounded-xl flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[10px] text-slate-400 block font-normal font-sans">عدد الفواتير المسترجعة</span>
            <span className="text-md font-black font-mono text-indigo-400 mt-1 block">
              {filteredInvoices.length} فاتورة
            </span>
            <span className="text-[9px] text-slate-500 mt-0.5 block font-sans">من أصل {archivedInvoices.length} محفوظة</span>
          </div>
          <div className="p-3 bg-indigo-500/10 rounded-lg text-indigo-400">
            <Receipt className="w-5 h-5" />
          </div>
        </div>

        {/* Pieces sold summary */}
        <div className="bg-slate-800/80 border border-slate-700 p-4 rounded-xl flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[10px] text-slate-400 block font-normal font-sans">إجمالي القطع المباعة المؤرشفة</span>
            <span className="text-md font-black font-mono text-purple-400 mt-1 block">
              {totalItemsCount} قطعة
            </span>
            <span className="text-[9px] text-slate-500 mt-0.5 block font-sans">متوسط {filteredInvoices.length > 0 ? (totalItemsCount / filteredInvoices.length).toFixed(1) : 0} قطعة/فاتورة</span>
          </div>
          <div className="p-3 bg-purple-500/10 rounded-lg text-purple-400">
            <Tag className="w-5 h-5" />
          </div>
        </div>

      </div>

      {/* Primary search parameters & database operations row */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5 space-y-4">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-indigo-400" />
              <span>مستودع الأرشيف ومحرك البحث التاريخي</span>
            </h3>
            <p className="text-[10px] text-slate-400 mt-0.5 font-sans">ابحث عبر رقم الفاتورة، اسم الزبون، أو الصنف المباع في السجلات القديمة المعزولة من اليومية الحالية للحد من بطء الأداء.</p>
          </div>

          {/* Quick empty action */}
          {archivedInvoices.length > 0 && (
            <button
              type="button"
              onClick={onClearAllArchive}
              className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/15 rounded-lg text-[10px] font-bold flex items-center gap-1.5 cursor-pointer transition-all shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>تفريغ الأرشيف نهائياً ({archivedInvoices.length})</span>
            </button>
          )}
        </div>

        {/* Filters Panel grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          
          {/* Text input search */}
          <div className="relative">
            <input
              type="text"
              placeholder="ابحث برقم الفاتورة، أو العميل، أو الصنف..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pr-9 pl-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-hidden text-right transition-all"
            />
            <Search className="absolute right-3 top-2.5 w-4 h-4 text-slate-500" />
            
            {searchTerm && (
              <button 
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute left-3 top-2.5 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Payment Method filter choice */}
          <select
            value={selectedMethod}
            onChange={(e) => setSelectedMethod(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-hidden"
          >
            <option value="all">جميع طرق الدفع والمبيعات</option>
            <option value="cash">نقدي (كاش)</option>
            <option value="mobicash">موبي كاش</option>
            <option value="sadad">سداد</option>
            <option value="tadawul">تداول</option>
            <option value="cheque">صك مصدق</option>
            <option value="debt">بالآجل (دين)</option>
          </select>

          {/* Timeframe option selection */}
          <div className="flex bg-slate-900 rounded-lg p-1 gap-1">
            <button
              type="button"
              onClick={() => setDateFilter('all')}
              className={`flex-1 py-1 text-[10px] font-bold rounded-md cursor-pointer text-center transition-all ${dateFilter === 'all' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800/40'}`}
            >
              كل المدد
            </button>
            <button
              type="button"
              onClick={() => setDateFilter('today')}
              className={`flex-1 py-1 text-[10px] font-bold rounded-md cursor-pointer text-center transition-all ${dateFilter === 'today' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800/40'}`}
            >
              اليوم
            </button>
            <button
              type="button"
              onClick={() => setDateFilter('week')}
              className={`flex-1 py-1 text-[10px] font-bold rounded-md cursor-pointer text-center transition-all ${dateFilter === 'week' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800/40'}`}
            >
              آخر 7 أيام
            </button>
            <button
              type="button"
              onClick={() => setDateFilter('month')}
              className={`flex-1 py-1 text-[10px] font-bold rounded-md cursor-pointer text-center transition-all ${dateFilter === 'month' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800/40'}`}
            >
              آخر شهر
            </button>
            <button
              type="button"
              onClick={() => setDateFilter('older')}
              className={`flex-1 py-1 text-[10px] font-bold rounded-md cursor-pointer text-center transition-all ${dateFilter === 'older' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800/40'}`}
            >
              أقدم
            </button>
          </div>

        </div>

      </div>

      {/* Main archive search table panel */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
        
        {filteredInvoices.length === 0 ? (
          <div className="text-center py-16 text-slate-500">
            <Receipt className="w-12 h-12 mx-auto text-slate-600 mb-3" />
            <p className="text-xs font-bold font-sans">لم نجد فواتير مطابقة لبحثك في الأرشيف التاريخي</p>
            <p className="text-[10px] text-slate-550 mt-1.5 font-sans">تأكد من تعديل شروط البحث أو تاريخ التصفية أو وسيلة الدفع المدخلة.</p>
          </div>
        ) : (
          <div className="overflow-x-auto text-right">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-850 text-slate-300 font-bold border-b border-slate-750">
                  <th className="p-3 text-right">رقم الفاتورة</th>
                  <th className="p-3 text-right">تاريخ المعاملة والتوقيت</th>
                  <th className="p-3 text-right">العميل المستفيد</th>
                  <th className="p-3 text-right">عدد الأصناف</th>
                  <th className="p-3 text-right">قيمة الفاتورة (دينار)</th>
                  <th className="p-3 text-right">معادل الدولار الموازي</th>
                  <th className="p-3 text-right">طريقة السداد</th>
                  <th className="p-3 text-center">الإجراءات والطباعة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-750">
                {filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-850/50 transition-colors">
                    
                    {/* Invoice Number */}
                    <td className="p-3 font-mono font-bold text-slate-100">
                      {inv.invoiceNumber}
                    </td>

                    {/* Transaction Time */}
                    <td className="p-3 text-slate-400 font-mono">
                      {new Date(inv.date).toLocaleDateString('ar-LY', { dateStyle: 'medium' })}
                      <span className="text-[10px] text-slate-500 mr-2">
                        {new Date(inv.date).toLocaleTimeString('ar-LY', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </td>

                    {/* Customer */}
                    <td className="p-3 text-slate-200 font-bold">
                      {getCustomerName(inv.customerId)}
                    </td>

                    {/* Items quantity */}
                    <td className="p-3 text-slate-400">
                      <span className="bg-slate-900 border border-slate-700/60 px-2 py-0.5 rounded font-mono text-[10px]">
                        {inv.items.length} صنف ({inv.items.reduce((sum, i) => sum + i.quantity, 0)} قطع)
                      </span>
                    </td>

                    {/* Total LYD */}
                    <td className="p-3 font-mono font-bold text-white">
                      {inv.totalLYD.toFixed(2)} د.ل
                    </td>

                    {/* Total USD */}
                    <td className="p-3 font-mono text-yellow-500">
                      ${inv.totalUSD.toFixed(2)}
                      <span className="text-[9px] text-slate-550 mr-1.5">(@{inv.exchangeRateUsed.toFixed(2)})</span>
                    </td>

                    {/* Payment Method Badge */}
                    <td className="p-3">
                      <span className={`px-2.5 py-1 text-[10px] rounded font-bold border ${getMethodColor(inv.paymentMethod)}`}>
                        {getMethodLabel(inv.paymentMethod)}
                      </span>
                    </td>

                    {/* Control and printing buttons */}
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        
                        {/* Reprint simulation */}
                        <button
                          type="button"
                          onClick={() => onPreviewInvoice(inv)}
                          className="p-1 px-2.5 bg-indigo-600/10 hover:bg-indigo-600 text-indigo-400 hover:text-white border border-indigo-500/20 rounded-md text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-all"
                          title="استعراض وإعادة طباعة الفاتورة"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>إعادة طباعة</span>
                        </button>

                        {/* Individual deletion */}
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`هل أنت متأكد من حذف الفاتورة رقم ${inv.invoiceNumber} نهائياً من الأرشيف؟ هذا الإجراء لا يمكن التراجع عنه!`)) {
                              onDeleteArchivedInvoice(inv.id);
                            }
                          }}
                          className="p-1.5 bg-slate-900 hover:bg-rose-500/15 text-slate-500 hover:text-rose-400 rounded-md cursor-pointer transition-all"
                          title="حذف من الأرشيف"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

    </div>
  );
}
