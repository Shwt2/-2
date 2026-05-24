import React, { useState } from 'react';
import { Customer, Supplier, SafeTransaction, PaymentMethod, Invoice } from '../types';
import { Users, Search, Plus, UserMinus, DollarSign, Receipt, CreditCard, Landmark, Check, UserCheck, ArrowDownToLine, ArrowUpFromLine, FileText, Printer, Eye, X } from 'lucide-react';

interface CustomersViewProps {
  customers: Customer[];
  suppliers: Supplier[];
  invoices: Invoice[];
  onUpdateCustomers: (updatedCustomers: Customer[]) => void;
  onUpdateSuppliers: (updatedSuppliers: Supplier[]) => void;
  onAddSafeTransaction: (tx: SafeTransaction) => void;
}

export default function CustomersView({ customers, suppliers, invoices, onUpdateCustomers, onUpdateSuppliers, onAddSafeTransaction }: CustomersViewProps) {
  // Tabs: Customers vs Suppliers
  const [activeSubTab, setActiveSubTab] = useState<'customers' | 'suppliers'>('customers');
  const [searchTerm, setSearchTerm] = useState('');

  // Account Statement Modal State
  const [selectedCustomerForStatement, setSelectedCustomerForStatement] = useState<Customer | null>(null);
  const [statementFilter, setStatementFilter] = useState<'all' | 'unpaid'>('all');
  const [statementViewMode, setStatementViewMode] = useState<'digital' | 'receipt'>('digital');

  // Add customer/supplier state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [initialDebt, setInitialDebt] = useState('0');

  // Repayment drawer/modal state
  const [selectedRepaymentEntity, setSelectedRepaymentEntity] = useState<{ type: 'customer' | 'supplier'; id: string } | null>(null);
  const [repaymentAmount, setRepaymentAmount] = useState('');
  const [repaymentMethod, setRepaymentMethod] = useState<PaymentMethod>('cash');
  const [repaymentNotes, setRepaymentNotes] = useState('');

  // Filtered lists
  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.phone.includes(searchTerm)
  );

  const filteredSuppliers = suppliers.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.phone.includes(searchTerm)
  );

  // Totals calculations
  const totalCustomersDebt = customers.reduce((sum, c) => sum + c.debt, 0);
  const totalSuppliersDebt = suppliers.reduce((sum, s) => sum + s.debt, 0);

  // Add new entity
  const handleAddEntity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const parsedDebt = parseFloat(initialDebt) || 0;

    if (activeSubTab === 'customers') {
      const newCustomer: Customer = {
        id: `cust-${Date.now()}`,
        name: newName.trim(),
        phone: newPhone.trim(),
        debt: parsedDebt
      };
      onUpdateCustomers([...customers, newCustomer]);
      
      // If there's an initial debt, we can log it
      if (parsedDebt > 0) {
        onAddSafeTransaction({
          id: `tx-${Date.now()}`,
          date: new Date().toISOString(),
          type: 'out',
          amount: parsedDebt,
          method: 'debt',
          description: `دين افتتاحي مقيد على الزبون الجديد: ${newCustomer.name}`
        });
      }
    } else {
      const newSupplier: Supplier = {
        id: `supp-${Date.now()}`,
        name: newName.trim(),
        phone: newPhone.trim(),
        debt: parsedDebt
      };
      onUpdateSuppliers([...suppliers, newSupplier]);
      
      if (parsedDebt > 0) {
        onAddSafeTransaction({
          id: `tx-${Date.now()}`,
          date: new Date().toISOString(),
          type: 'in',
          amount: parsedDebt,
          method: 'debt',
          description: `دين مالي سابق مستحق للمورد: ${newSupplier.name}`
        });
      }
    }

    // Reset Form
    setNewName('');
    setNewPhone('');
    setInitialDebt('0');
    setShowAddForm(false);
  };

  // Process Repayment (سداد دفعة مادية)
  const handleRepaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRepaymentEntity || !repaymentAmount) return;

    const amount = parseFloat(repaymentAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('الرجاء إدخال قيمة مالية صحيحة أكبر من الصفر.');
      return;
    }

    if (selectedRepaymentEntity.type === 'customer') {
      const target = customers.find(c => c.id === selectedRepaymentEntity.id);
      if (!target) return;

      if (amount > target.debt) {
        alert(`تنبيه: المبلغ المدخل (${amount} د.ل) أكبر من إجمالي دين الزبون الحالي (${target.debt} د.ل)!`);
        return;
      }

      // Deduct customer debt
      const updated = customers.map(c => 
        c.id === target.id ? { ...c, debt: Math.max(0, c.debt - amount) } : c
      );
      onUpdateCustomers(updated);

      // Log safe deposit INFLOW (سند قبض)
      onAddSafeTransaction({
        id: `tx-${Date.now()}`,
        date: new Date().toISOString(),
        type: 'in',
        amount,
        method: repaymentMethod,
        description: `سند قبض - تسديد دين جزئي من الزبون: ${target.name}. ${repaymentNotes ? `ملاحظات: ${repaymentNotes}` : ''}`
      });

      alert(`تم بنجاح استلام وقيد سداد الدفعة (${amount} د.ل) من الزبون ${target.name}.`);

    } else {
      const target = suppliers.find(s => s.id === selectedRepaymentEntity.id);
      if (!target) return;

      if (amount > target.debt) {
        alert(`تنبيه: المبلغ المدخل (${amount} د.ل) أكبر من إجمالي الآجل المستحق للمورد (${target.debt} د.ل)!`);
        return;
      }

      // Deduct our supplier debt
      const updated = suppliers.map(s => 
        s.id === target.id ? { ...s, debt: Math.max(0, s.debt - amount) } : s
      );
      onUpdateSuppliers(updated);

      // Log safe deposit OUTFLOW (سند صرف للمورّد)
      onAddSafeTransaction({
        id: `tx-${Date.now()}`,
        date: new Date().toISOString(),
        type: 'out',
        amount,
        method: repaymentMethod,
        description: `سند صرف للمورد - تسليم دفعة مالية من الحساب لشركة: ${target.name}. ${repaymentNotes ? `ملاحظات: ${repaymentNotes}` : ''}`
      });

      alert(`تم بنجاح قيد صرف وتسليم الدفعة (${amount} د.ل) للمورد ${target.name}.`);
    }

    // Reset
    setSelectedRepaymentEntity(null);
    setRepaymentAmount('');
    setRepaymentNotes('');
  };

  const getRepaymentTargetName = () => {
    if (!selectedRepaymentEntity) return '';
    if (selectedRepaymentEntity.type === 'customer') {
      return customers.find(c => c.id === selectedRepaymentEntity.id)?.name || '';
    } else {
      return suppliers.find(s => s.id === selectedRepaymentEntity.id)?.name || '';
    }
  };

  const currentRepaymentLimit = () => {
    if (!selectedRepaymentEntity) return 0;
    if (selectedRepaymentEntity.type === 'customer') {
      return customers.find(c => c.id === selectedRepaymentEntity.id)?.debt || 0;
    } else {
      return suppliers.find(s => s.id === selectedRepaymentEntity.id)?.debt || 0;
    }
  };

  return (
    <div className="space-y-6 text-right font-sans" dir="rtl">
      
      {/* Debt indicators */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-800 border border-slate-705 p-5 rounded-xl flex items-center justify-between shadow-xs">
          <div>
            <span className="text-xs text-slate-400 font-sans">إجمالي الديون المعلقة المستحقة (لنا على الزبائن)</span>
            <div className="text-2xl font-black font-mono text-emerald-450 mt-1">{totalCustomersDebt.toFixed(2)} د.ل</div>
            <p className="text-[10px] text-slate-500 mt-1">ديون الكاشير الآجلة المسجلة</p>
          </div>
          <ArrowDownToLine className="w-10 h-10 text-emerald-500/20" />
        </div>

        <div className="bg-slate-800 border border-slate-750 p-5 rounded-xl flex items-center justify-between shadow-xs">
          <div>
            <span className="text-xs text-slate-400 font-sans">إجمالي المستحقات المطلوبة منا (ديون الموردين والشركات)</span>
            <div className="text-2xl font-black font-mono text-red-400 mt-1">{totalSuppliersDebt.toFixed(2)} د.ل</div>
            <p className="text-[10px] text-slate-500 mt-1">ديون مشتريات الجرد والتوريد</p>
          </div>
          <ArrowUpFromLine className="w-10 h-10 text-rose-500/20" />
        </div>
      </div>

      {/* Main SubTab toggles */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden shadow-sm">
        <div className="bg-slate-850 p-2 border-b border-slate-700 flex justify-between items-center">
          <div className="flex bg-slate-900 rounded-lg p-1 gap-1">
            <button
              type="button"
              onClick={() => { setActiveSubTab('customers'); setShowAddForm(false); }}
              className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-all ${activeSubTab === 'customers' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              ديون الزبائن والعملاء ({customers.length})
            </button>
            <button
              type="button"
              onClick={() => { setActiveSubTab('suppliers'); setShowAddForm(false); }}
              className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-all ${activeSubTab === 'suppliers' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              حسابات الديون للموردين ({suppliers.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm(prev => !prev)}
            className="px-3 py-1.5 text-xs bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{activeSubTab === 'customers' ? 'زبون جديد' : 'مورد جديد'}</span>
          </button>
        </div>

        {/* Collapsible Fast Creation Form */}
        {showAddForm && (
          <form onSubmit={handleAddEntity} className="p-4 bg-slate-900/40 border-b border-slate-700 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-xs text-slate-400 mb-1">الاسم الكامل *</label>
              <input
                type="text"
                required
                placeholder="مثال: صالح الترهوني الكاشف"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 text-white text-xs rounded p-2 text-right"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">رقم هاتف المدار / ليبيانا</label>
              <input
                type="text"
                placeholder="091-XXXXXXX"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 text-white text-xs rounded p-2 text-left font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">قيمة الدين المستحق الافتتاحي (د.ل)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={initialDebt}
                onChange={(e) => setInitialDebt(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 text-white text-xs rounded p-2 text-center font-mono"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded cursor-pointer"
              >
                حفظ القيد
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3 py-2 bg-slate-850 hover:bg-slate-700 text-slate-300 text-xs rounded cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </form>
        )}

        {/* Search bar layout */}
        <div className="p-4 bg-slate-850/50 border-b border-slate-700 flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder={activeSubTab === 'customers' ? 'ابحث في أسماء الزبائن أو أرقام الهواتف...' : 'ابحث في الموردين والموزعين...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pr-10 pl-3 py-1.5 bg-slate-900 border border-slate-650 rounded-lg text-white font-sans text-xs"
            />
            <Search className="absolute right-3 top-2 w-4.5 h-4.5 text-slate-500" />
          </div>
        </div>

        {/* Directory Tables */}
        <div className="overflow-x-auto">
          {activeSubTab === 'customers' ? (
            <table className="w-full text-right text-xs text-slate-300">
              <thead className="bg-slate-900/60 text-slate-400 text-[10px] uppercase font-bold">
                <tr className="border-b border-slate-700/80">
                  <th className="p-3">اسم الزبون</th>
                  <th className="p-3">رقم الهاتف</th>
                  <th className="p-3 text-center">نوع الزبون</th>
                  <th className="p-3 text-left">قيمة الدين المسجل على الزبون</th>
                  <th className="p-3 text-center">إجراءات سريعة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-slate-500">لا يوجد زبائن يطابقون تصفية البحث الحالي</td>
                  </tr>
                ) : (
                  filteredCustomers.map(c => (
                    <tr key={c.id} className="hover:bg-slate-850/40">
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCustomerForStatement(c);
                            setStatementFilter('all');
                            setStatementViewMode('digital');
                          }}
                          className="font-bold text-indigo-400 hover:text-indigo-300 hover:underline text-right flex items-center gap-1.5 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5 shrink-0" />
                          <span>{c.name}</span>
                        </button>
                      </td>
                      <td className="p-3 font-mono text-slate-400">{c.phone || 'غير مسجل'}</td>
                      <td className="p-3 text-center">
                        {c.id === 'c4' ? (
                          <span className="text-[10px] bg-slate-700 text-slate-300 px-2 py-0.5 rounded">نقدي فقط (زبون عام)</span>
                        ) : (
                          <span className="text-[10px] bg-indigo-505/10 text-indigo-350 border border-indigo-505/15 px-2 py-0.5 rounded">آجل بالدين</span>
                        )}
                      </td>
                      <td className={`p-3 text-left font-mono font-bold text-sm ${c.debt > 0 ? 'text-rose-450' : 'text-slate-500'}`}>
                        {c.debt.toFixed(2)} د.ل
                      </td>
                      <td className="p-3 text-center">
                        {c.debt > 0 && c.id !== 'c4' && (
                          <button
                            type="button"
                            onClick={() => setSelectedRepaymentEntity({ type: 'customer', id: c.id })}
                            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 space-x-1 hover:text-white rounded text-[11px] font-bold cursor-pointer transition-colors"
                          >
                            <span>تسديد دفعة دين</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-right text-xs text-slate-300">
              <thead className="bg-slate-900/60 text-slate-400 text-[10px] uppercase font-bold">
                <tr className="border-b border-slate-700/80">
                  <th className="p-3">اسم المورد / الشركة</th>
                  <th className="p-3">رقم الهاتف</th>
                  <th className="p-3 text-left">مجموع المبالغ المقيدة علينا لهم</th>
                  <th className="p-3 text-center">عمليات السداد والوفاء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredSuppliers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-slate-500">الموردون فارغون حالياً</td>
                  </tr>
                ) : (
                  filteredSuppliers.map(s => (
                    <tr key={s.id} className="hover:bg-slate-850/40">
                      <td className="p-3 font-bold text-slate-100">{s.name}</td>
                      <td className="p-3 font-mono text-slate-400">{s.phone || 'غير مسجل'}</td>
                      <td className={`p-3 text-left font-mono font-bold text-sm ${s.debt > 0 ? 'text-amber-500' : 'text-slate-500'}`}>
                        {s.debt.toFixed(2)} د.ل
                      </td>
                      <td className="p-3 text-center">
                        {s.debt > 0 && (
                          <button
                            type="button"
                            onClick={() => setSelectedRepaymentEntity({ type: 'supplier', id: s.id })}
                            className="px-2.5 py-1 bg-amber-600 hover:bg-amber-550 rounded text-[11px] font-bold cursor-pointer text-slate-100 transition-colors"
                          >
                            <span>دفع حوالة مالية لهم</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Repayment Settlement Modal */}
      {selectedRepaymentEntity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 drop-shadow-xl font-sans text-right" dir="rtl">
          <div className="bg-slate-800 border border-slate-705 rounded-xl max-w-md w-full overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 bg-slate-855 border-b border-slate-700 flex justify-between items-center flex-row-reverse">
              <h3 className="text-sm font-bold text-white">
                {selectedRepaymentEntity.type === 'customer' ? 'تسجيل سند قبض ديون' : 'تسجيل سند صرف للمورّدين'}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedRepaymentEntity(null)}
                className="text-slate-400 hover:text-white text-xs"
              >
                إغلاق
              </button>
            </div>

            <form onSubmit={handleRepaymentSubmit} className="p-5 space-y-4">
              <div className="bg-slate-900/60 p-3 rounded border border-slate-750">
                <p className="text-xs text-slate-400">الطرف المعامل:</p>
                <p className="text-sm font-bold text-white mt-1">{getRepaymentTargetName()}</p>
                
                <div className="flex justify-between items-center mt-3 border-t border-slate-800 pt-2 text-xs">
                  <span className="text-slate-400">إجمالي الدين الحالي المستحق:</span>
                  <span className="font-mono font-bold text-white">{currentRepaymentLimit().toFixed(2)} د.ل</span>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">المبلغ المراد سداده واقتطاعه (د.ل) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder={`الحد الأقصى ${currentRepaymentLimit()}`}
                  value={repaymentAmount}
                  onChange={(e) => setRepaymentAmount(e.target.value)}
                  className="w-full bg-slate-900 border border-emerald-500 font-bold text-emerald-350 rounded px-3 py-1.5 text-center font-mono text-sm focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">طريقة السداد الفعلية</label>
                <select
                  value={repaymentMethod}
                  onChange={(e) => setRepaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full bg-slate-900 border border-slate-650 text-white rounded p-1.5 text-xs text-right cursor-pointer"
                >
                  <option value="cash">نقداً (كاش)</option>
                  <option value="mobicash">موبي كاش (MobiCash)</option>
                  <option value="sadad">سداد (Sadad)</option>
                  <option value="tadawul">تداول (Tadawul)</option>
                  <option value="cheque">صك مصدق</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">ملاحظات السند / رقم الإيصال</label>
                <textarea
                  placeholder="اكتب أي ملاحظة كتوثيق للسحب والسداد..."
                  rows={2}
                  value={repaymentNotes}
                  onChange={(e) => setRepaymentNotes(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-650 text-white rounded p-2 text-xs text-right resize-none"
                />
              </div>

              <div className="flex gap-2.5 pt-4 border-t border-slate-700 justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedRepaymentEntity(null)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-350 text-xs rounded-lg cursor-pointer"
                >
                  تراجع
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  تثبيت وقيد السند ماليـاً
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Customer Account Statement Modal (كشف حساب الزبون التفصيلي) */}
      {selectedCustomerForStatement && (() => {
        // Compute allocations using dynamic FIFO
        const getStatementRows = (customer: Customer) => {
          const sortedInvoices = [...invoices]
            .filter(inv => inv.customerId === customer.id && inv.paymentMethod === 'debt')
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

          let remainingDebt = customer.debt;
          const rows = [];

          for (const inv of sortedInvoices) {
            if (remainingDebt <= 0) {
              rows.push({
                id: inv.id,
                date: inv.date,
                type: 'invoice' as const,
                reference: `فاتورة مبيعات #${inv.invoiceNumber}`,
                itemsSummary: inv.items.map(item => `${item.name} (${item.quantity})`).join(' ، '),
                total: inv.totalLYD,
                unpaid: 0,
                paid: inv.totalLYD,
                invoiceDetails: inv
              });
            } else if (remainingDebt >= inv.totalLYD) {
              rows.push({
                id: inv.id,
                date: inv.date,
                type: 'invoice' as const,
                reference: `فاتورة مبيعات #${inv.invoiceNumber}`,
                itemsSummary: inv.items.map(item => `${item.name} (${item.quantity})`).join(' ، '),
                total: inv.totalLYD,
                unpaid: inv.totalLYD,
                paid: 0,
                invoiceDetails: inv
              });
              remainingDebt -= inv.totalLYD;
            } else {
              const unpaid = remainingDebt;
              const paid = inv.totalLYD - unpaid;
              rows.push({
                id: inv.id,
                date: inv.date,
                type: 'invoice' as const,
                reference: `فاتورة مبيعات #${inv.invoiceNumber}`,
                itemsSummary: inv.items.map(item => `${item.name} (${item.quantity})`).join(' ، '),
                total: inv.totalLYD,
                unpaid: unpaid,
                paid: paid,
                invoiceDetails: inv
              });
              remainingDebt = 0;
            }
          }

          if (remainingDebt > 0) {
            rows.push({
              id: 'initial-balance',
              date: new Date(customer.id.includes('cust-') ? parseInt(customer.id.replace('cust-', '')) : Date.now() - 30 * 24 * 3600 * 1000).toISOString(),
              type: 'initial' as const,
              reference: 'دين افتتاحي / ذمم سابقة',
              itemsSummary: 'ذمم ذمم مالية سابقة مقيدة على الزبون عند إنشاء الحساب',
              total: remainingDebt,
              unpaid: remainingDebt,
              paid: 0
            });
          }

          return rows.reverse();
        };

        const statementRows = getStatementRows(selectedCustomerForStatement);
        const filteredRows = statementFilter === 'unpaid' ? statementRows.filter(r => r.unpaid > 0) : statementRows;
        
        // Compute metrics
        const totalPurchasesSum = statementRows.reduce((sum, r) => sum + r.total, 0);
        const totalOutstanding = selectedCustomerForStatement.debt;
        const totalPaidSum = Math.max(0, totalPurchasesSum - totalOutstanding);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 drop-shadow-2xl overflow-y-auto" dir="rtl">
            <div className="bg-slate-900 border border-slate-755 rounded-2xl max-w-2xl w-full text-right shadow-2xl flex flex-col my-4 max-h-[90vh]">
              
              {/* Modal Header */}
              <div className="px-6 py-4 bg-slate-850 border-b border-slate-800 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-indigo-600/20 text-indigo-400 rounded-lg">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white">كشف حساب زبون تفصيلي</h3>
                    <p className="text-[10px] text-slate-400 font-sans mt-0.5">سجل الفواتير الآجلة والمدفوعات والذمم المعلقة</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCustomerForStatement(null)}
                  className="p-1.5 bg-slate-805 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Customer quick profile info */}
              <div className="p-6 bg-slate-950/35 border-b border-slate-850 shrink-0">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <span className="text-[10px] text-indigo-400 font-bold block uppercase tracking-wider font-mono">ملف الزبون والمستند المالي</span>
                    <h4 className="text-md font-bold text-white mt-1">{selectedCustomerForStatement.name}</h4>
                    <span className="text-xs text-slate-500 font-mono inline-block mt-1">{selectedCustomerForStatement.phone || 'الهاتف غير مسجل'}</span>
                  </div>

                  {/* Financial Status Quick Indicators */}
                  <div className="grid grid-cols-3 gap-2.5 w-full sm:w-auto shrink-0 text-center">
                    <div className="bg-slate-850/80 border border-slate-800 px-3 py-2 rounded-lg mini-card">
                      <span className="text-[9px] text-slate-400 block font-sans">إجمالي الذمم السابقة</span>
                      <span className="text-xs font-bold font-mono text-slate-200 mt-1 block">{totalPurchasesSum.toFixed(2)} د.ل</span>
                    </div>
                    <div className="bg-emerald-500/5 border border-emerald-500/10 px-3 py-2 rounded-lg mini-card">
                      <span className="text-[9px] text-emerald-450 block font-sans">المسدّد الكلي</span>
                      <span className="text-xs font-bold font-mono text-emerald-400 mt-1 block">{totalPaidSum.toFixed(2)} د.ل</span>
                    </div>
                    <div className="bg-rose-500/5 border border-rose-500/15 px-3 py-2 rounded-lg mini-card">
                      <span className="text-[9px] text-rose-450 block font-sans">الدين المتبقي (الآن)</span>
                      <span className="text-sm font-black font-mono text-rose-400 mt-0.5 block">{totalOutstanding.toFixed(2)} د.ل</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* View options & Filters */}
              <div className="px-6 py-3 bg-slate-850/50 border-b border-slate-800 flex flex-wrap justify-between items-center gap-3 shrink-0">
                
                {/* 1. Unpaid filter */}
                <div className="flex bg-slate-900 rounded-lg p-1 gap-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setStatementFilter('all')}
                    className={`px-3 py-1 rounded-md transition-all cursor-pointer font-bold ${statementFilter === 'all' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                  >
                    كل المعاملات الآجلة ({statementRows.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatementFilter('unpaid')}
                    className={`px-3 py-1 rounded-md transition-all cursor-pointer font-bold ${statementFilter === 'unpaid' ? 'bg-rose-600/20 text-rose-300 border border-rose-500/20' : 'text-slate-400 hover:text-white'}`}
                  >
                    غير المسددة فقط ({statementRows.filter(r => r.unpaid > 0).length})
                  </button>
                </div>

                {/* 2. Format filter */}
                <div className="flex bg-slate-900 rounded-lg p-0.5 text-[10px] items-center">
                  <span className="text-slate-500 px-2 font-sans">تنسيق العرض:</span>
                  <button
                    type="button"
                    onClick={() => setStatementViewMode('digital')}
                    className={`px-2.5 py-1 rounded transition-all cursor-pointer font-bold ${statementViewMode === 'digital' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'}`}
                  >
                    تقرير تفصيلي
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatementViewMode('receipt')}
                    className={`px-2.5 py-1 rounded transition-all cursor-pointer font-bold ${statementViewMode === 'receipt' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'}`}
                  >
                    محاكاة الوصل الحراري (طباعة)
                  </button>
                </div>

              </div>

              {/* Modal Body / Scrollable Area */}
              <div className="flex-1 overflow-y-auto p-6 bg-slate-900/40">
                {selectedCustomerForStatement.id === 'c4' ? (
                  <div className="text-center py-12 text-slate-500">
                    <Users className="w-12 h-12 mx-auto text-slate-600 mb-3" />
                    <p className="text-xs font-bold font-sans">الزبون العام (النقدي)</p>
                    <p className="text-[10px] text-slate-500 mt-1 max-w-sm mx-auto font-sans">هذا الحساب مخصص لمبيعات الكاش المباشرة ولا يقبل البيع بالآجل أو تقييد ديون مالية في الدفتر.</p>
                  </div>
                ) : filteredRows.length === 0 ? (
                  <div className="text-center py-12 text-slate-500">
                    <Receipt className="w-12 h-12 mx-auto text-slate-600 mb-3" />
                    <p className="text-xs font-bold font-sans">
                      {statementFilter === 'unpaid' ? 'لا يوجد فواتير آجلة غير مسددة حالياً' : 'دفتر الآجل فارغ تماماً'}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-1 font-sans">الرصيد المحاسبي لهذا العميل سليم وخالٍ من الذمم المعلقة.</p>
                  </div>
                ) : statementViewMode === 'digital' ? (
                  
                  // A. DIGITAL DETAILED LEDGER REPORT FOR OFFICE VIEW
                  <div className="space-y-4">
                    {filteredRows.map((row) => (
                      <div 
                        key={row.id} 
                        className={`bg-slate-850/70 rounded-xl border p-4.5 space-y-3 transition-all ${
                          row.unpaid === 0 
                            ? 'border-emerald-500/15 bg-slate-850/45 opacity-85 hover:opacity-100' 
                            : row.unpaid < row.total 
                            ? 'border-amber-500/25 bg-slate-850/60 shadow-xs' 
                            : 'border-slate-800 bg-slate-850/90 shadow-sm border-slate-700/60'
                        }`}
                      >
                        
                        {/* Row metadata header */}
                        <div className="flex justify-between items-start gap-2">
                          <div>
                            <span className="text-[10px] text-slate-500 font-sans block">{new Date(row.date).toLocaleDateString('ar-LY', { dateStyle: 'medium' })}</span>
                            <h5 className="text-xs font-bold text-slate-100 flex items-center gap-1.5 mt-0.5">
                              {row.type === 'invoice' ? <Receipt className="w-3.5 h-3.5 text-indigo-400" /> : <Landmark className="w-3.5 h-3.5 text-amber-400" />}
                              <span>{row.reference}</span>
                            </h5>
                          </div>
                          
                          {/* Row Status Badge */}
                          {row.unpaid === 0 ? (
                            <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                              <Check className="w-3 h-3" />
                              تم السداد كاملاً
                            </span>
                          ) : row.unpaid < row.total ? (
                            <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                              تم تسديد {((row.total - row.unpaid) / row.total * 100).toFixed(0)}% (متبقي جزئي)
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-rose-400 bg-rose-500/10 border border-rose-500/15 px-2 py-0.5 rounded-full">
                              مطلوب السداد بالكامل
                            </span>
                          )}
                        </div>

                        {/* Invoice Items summary display */}
                        <div className="bg-slate-955/50 rounded-lg p-3 text-xs space-y-1.5 border border-slate-800/60">
                          <span className="text-[9px] text-slate-500 block font-sans">بنود الفاتورة والتفاصيل:</span>
                          {row.invoiceDetails ? (
                            <div className="space-y-1">
                              {row.invoiceDetails.items.map((it, idx) => (
                                <div key={idx} className="flex justify-between items-center text-[11px] text-slate-300">
                                  <span>{it.name} <span className="text-[10px] text-slate-500">× {it.quantity}</span></span>
                                  <span className="font-mono text-slate-400">({it.price.toFixed(2)} د.ل)</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[11px] text-slate-400 leading-relaxed font-sans">{row.itemsSummary}</p>
                          )}

                          {row.invoiceDetails?.signatureImage && (
                            <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between gap-1 bg-slate-900/40 p-1.5 rounded-md">
                              <span className="text-[10px] text-amber-400 font-bold flex items-center gap-1 font-sans">
                                ✍️ معزز بتوقيع تأكيدي للزبون
                              </span>
                              <div className="bg-white p-0.5 rounded border border-slate-700/55">
                                <img 
                                  src={row.invoiceDetails.signatureImage} 
                                  alt="توقيع الزبون" 
                                  className="h-8 max-w-[120px] object-contain"
                                  referrerPolicy="no-referrer"
                                />
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Financial figures footer breakdown */}
                        <div className="grid grid-cols-3 gap-3 border-t border-slate-800/80 pt-2.5 text-center text-xs">
                          <div>
                            <span className="text-[10px] text-slate-500 block">إجمالي الذمة</span>
                            <span className="font-mono font-bold text-slate-300 mt-1 block">{row.total.toFixed(2)} د.ل</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-emerald-500/60 block">المدفوع المستقطع</span>
                            <span className="font-mono font-bold text-emerald-400 mt-1 block">{(row.total - row.unpaid).toFixed(2)} د.ل</span>
                          </div>
                          <div className="bg-slate-900/60 rounded px-2 py-1 select-all">
                            <span className="text-[10px] text-rose-450 block font-bold">المطلوب العالق</span>
                            <span className={`font-mono font-extrabold mt-1 block text-sm ${row.unpaid > 0 ? 'text-rose-450' : 'text-slate-400'}`}>{row.unpaid.toFixed(2)} د.ل</span>
                          </div>
                        </div>

                      </div>
                    ))}
                  </div>

                ) : (

                  // B. MONOCHROME CLASSIC THERMAL TAPE SIMULATOR
                  <div className="max-w-xs mx-auto bg-amber-50/95 text-slate-950 font-mono p-5 rounded shadow-xl border border-amber-100/30 text-right select-all" style={{ fontFamily: 'monospace, Courier, "Fira Code"' }}>
                    
                    {/* Simulated tear cuts top */}
                    <div className="text-center text-slate-400 text-xs tracking-widest leading-none mb-4">
                      - - - - - - - - - - - - - - - - - - - -
                    </div>

                    {/* Logo heading */}
                    <div className="text-center font-bold text-sm">
                      *** كشف حساب آجل تفصيلي ***
                    </div>
                    <div className="text-center text-[10px] mt-1 text-slate-600 block font-sans">
                      منظومة مبيعات ومخازن دلفي الكلاسيكية
                    </div>
                    
                    <div className="border-t border-dashed border-slate-500 my-2 pt-2 text-[11px] leading-relaxed">
                      <div>الزبون: {selectedCustomerForStatement.name}</div>
                      <div>الهاتف: {selectedCustomerForStatement.phone || 'غير مسجل'}</div>
                      <div>تاريخ الاستخراج: {new Date().toLocaleDateString('ar-LY', { dateStyle: 'short' })}</div>
                    </div>

                    <div className="border-t border-dashed border-slate-500 my-2 pt-2">
                      <div className="font-bold text-[11px] pb-1.5 text-center">
                        -- المعاملات والذمم العالقة --
                      </div>
                      
                      <table className="w-full text-[10px] text-right">
                        <thead>
                          <tr className="border-b border-dashed border-slate-500 font-sans">
                            <th className="pb-1 text-right">البيان والتاريخ</th>
                            <th className="pb-1 text-left text-slate-700">القيمة</th>
                            <th className="pb-1 text-left">المطلوب</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-dashed divide-slate-350">
                          {filteredRows.map(row => (
                            <tr key={row.id}>
                              <td className="py-1.5">
                                <span className="font-bold block text-slate-900">{row.reference}</span>
                                <span className="text-[9px] text-slate-600 block font-sans">{new Date(row.date).toLocaleDateString('en-GB')}</span>
                              </td>
                              <td className="py-1.5 text-left text-slate-700 font-mono">{row.total.toFixed(2)}</td>
                              <td className="py-1.5 text-left text-rose-850 font-bold font-mono">{row.unpaid.toFixed(2)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="border-t-2 border-dashed border-slate-900 mt-2 pt-2.5 text-xs text-slate-950 space-y-1.5 leading-none">
                      <div className="flex justify-between">
                        <span>إجمالي التقييد المالي:</span>
                        <span className="font-bold font-mono">{totalPurchasesSum.toFixed(2)} د.ل</span>
                      </div>
                      <div className="flex justify-between text-emerald-900">
                        <span>إجمالي المستقطع المدفوع:</span>
                        <span className="font-bold font-mono font-bold">-{totalPaidSum.toFixed(2)} د.ل</span>
                      </div>
                      <div className="flex justify-between text-[13px] font-black border-t border-slate-900 pt-2 text-rose-900">
                        <span>صافي الدين المطلـوب:</span>
                        <span className="font-mono">{totalOutstanding.toFixed(2)} د.ل</span>
                      </div>
                    </div>

                    {/* Simulated cut/footer at bottom */}
                    <div className="text-center font-sans text-[10px] text-slate-500 mt-6 pt-2 border-t border-dashed border-slate-400">
                      شكراً لثقتكم بنا<br />تم سحب الحساب ومطابقته آلياً
                    </div>
                    <div className="text-center text-slate-400 text-xs tracking-widest leading-none mt-4">
                      - - - - - - - - - - - - - - - - - - - -
                    </div>

                  </div>
                )}
              </div>

              {/* Modal Footer actions */}
              <div className="px-6 py-4 bg-slate-850 border-t border-slate-800 flex justify-between gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedCustomerForStatement(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-705 text-slate-300 hover:text-white text-xs rounded-xl font-bold cursor-pointer transition-all"
                >
                  إغلاق كشف الحساب
                </button>
                
                {/* Simulated print button */}
                <button
                  type="button"
                  onClick={() => {
                    // Quick browser print simulation & advice
                    alert(`محاكاة عملية المطابقة والطباعة:\n\nتم إرسال كشف حساب الزبون المحاسبي لخط الطباعة.\n\nإن كنت متصلاً بطابعة فواتير أو طابعة حرارية، فيمكنك الاستعانة بأمر طباعة المتصفح مباشرة.`);
                    window.print();
                  }}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-505 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer transition-all hover:shadow-lg shadow-indigo-600/10"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة الكشف المالي</span>
                </button>
              </div>

            </div>
          </div>
        );
      })()}

    </div>
  );
}
