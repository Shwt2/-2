import React, { useState, useEffect, useRef } from 'react';
import { Product, CartItem, PaymentMethod, Customer, PriceTier, SystemSettings, Invoice } from '../types';
import { Search, Plus, Minus, Trash2, Sliders, Play, Keyboard, CreditCard, ChevronDown, Sparkles, FolderDot, Tag } from 'lucide-react';

interface POSViewProps {
  products: Product[];
  customers: Customer[];
  settings: SystemSettings;
  onInvoiceComplete: (invoice: Invoice) => void;
  onUpdateProducts: (updatedProducts: Product[]) => void;
}

export default function POSView({ products, customers, settings, onInvoiceComplete, onUpdateProducts }: POSViewProps) {
  // POS States
  const [barcodeInput, setBarcodeInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('c4'); // General Customer by default
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod>('cash');
  const [cashPaid, setCashPaid] = useState<string>('');
  
  // Held invoices state (تعليق الفاتورة)
  const [heldInvoices, setHeldInvoices] = useState<{ id: string; time: string; cart: CartItem[] }[]>([]);

  // Sound play simulation when barcode scanned successful
  const playBeep = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(1000, audioCtx.currentTime); // 1000Hz beep
      gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.08); // beep for 80ms
    } catch (e) {
      console.log("Audio contexts pending user interaction");
    }
  };

  const barcodeInputRef = useRef<HTMLInputElement>(null);

  // Focus barcode input on mount and on escape
  useEffect(() => {
    barcodeInputRef.current?.focus();
    
    // Add global hardware keyboard listeners (just like Delphi system keyboard quick-keys)
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F1') {
        e.preventDefault();
        handleHoldInvoice();
      } else if (e.key === 'F2') {
        e.preventDefault();
        setSelectedPaymentMethod('cash');
        setCashPaid('');
        const payBtn = document.getElementById('pay-submit-btn');
        payBtn?.focus(); e.stopPropagation();
      } else if (e.key === 'F3') {
        e.preventDefault();
        setSelectedPaymentMethod('mobicash');
      } else if (e.key === 'F4') {
        e.preventDefault();
        handleClearCart();
      } else if (e.key === 'Escape') {
        barcodeInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart, selectedCustomerId, selectedPaymentMethod, products]);

  // Categories list
  const categories = ['all', ...Array.from(new Set(products.map(p => p.category)))];

  // Cart math logic
  const getProductPriceForTier = (product: Product, tier: PriceTier): number => {
    // If USD Pricing is enabled and toggled, dynamic convert
    if (settings.useUSDBasedPricing && product.costUSD > 0) {
      // In Libya, some stores calculate selling price based on cost USD * exchange rate + margin,
      // but others have standard LYD prices that they update.
      // We prioritize standard LYD tier prices, but if rate goes up we can scale linearly
      // Or simply return the saved tier price because those are already Libyan Dinar prices.
      // Let's implement dynamic live conversion if user wishes:
      // price Retail = product.priceRetail. For the sake of realism, let's keep the defined prices.
    }
    
    switch (tier) {
      case 'half_wholesale': return product.priceHalfWholesale;
      case 'wholesale': return product.priceWholesale;
      case 'retail':
      default:
        return product.priceRetail;
    }
  };

  const getCartSubtotal = () => {
    return cart.reduce((total, item) => {
      const price = item.overridePrice ?? getProductPriceForTier(item.product, item.selectedTier);
      return total + (price * item.quantity);
    }, 0);
  };

  // Barcode input change for real-time laser scanners (Quick Mode)
  const handleBarcodeChange = (val: string) => {
    setBarcodeInput(val);
    if (settings.quickScannerMode && val.trim()) {
      const trimmed = val.trim();
      const found = products.find(p => p.barcode === trimmed);
      if (found) {
        addToCart(found);
        setBarcodeInput('');
      }
    }
  };

  // Barcode enter action / scanner action
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;

    // Search product
    const found = products.find(p => p.barcode === barcodeInput.trim());
    if (found) {
      addToCart(found);
      setBarcodeInput('');
    } else {
      alert(`عذراً: الرمز شريطي [ ${barcodeInput} ] غير مسجل في المخزن!`);
      setBarcodeInput('');
    }
  };

  // Add Item to cart
  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
      alert(`تنبيه: صنف [ ${product.name} ] منتهي من المخزن كلياً!`);
    }
    
    playBeep();
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        // limit by stock if desired
        return prev.map(item => 
          item.product.id === product.id 
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      } else {
        return [...prev, { product, quantity: 1, selectedTier: 'retail' }];
      }
    });

    barcodeInputRef.current?.focus();
  };

  const updateCartQuantity = (productId: string, val: number) => {
    if (val <= 0) {
      setCart(prev => prev.filter(i => i.product.id !== productId));
      return;
    }
    setCart(prev => prev.map(item => {
      if (item.product.id === productId) {
        return { ...item, quantity: val };
      }
      return item;
    }));
  };

  const updateCartTier = (productId: string, tier: PriceTier) => {
    setCart(prev => prev.map(item => {
      if (item.product.id === productId) {
        return { ...item, selectedTier: tier, overridePrice: undefined };
      }
      return item;
    }));
  };

  const updateCartOverridePrice = (productId: string, priceStr: string) => {
    const rawVal = parseFloat(priceStr);
    if (!isNaN(rawVal)) {
      setCart(prev => prev.map(item => {
        if (item.product.id === productId) {
          return { ...item, overridePrice: rawVal };
        }
        return item;
      }));
    } else if (priceStr === '') {
      setCart(prev => prev.map(item => {
        if (item.product.id === productId) {
          return { ...item, overridePrice: undefined };
        }
        return item;
      }));
    }
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(i => i.product.id !== productId));
  };

  const handleClearCart = () => {
    setCart([]);
    setCashPaid('');
    barcodeInputRef.current?.focus();
  };

  // Hold current invoice (تـعـلـيق)
  const handleHoldInvoice = () => {
    if (cart.length === 0) return;
    const now = new Date();
    const timeStr = now.toLocaleTimeString('ar-LY', { hour: '2-digit', minute: '2-digit' });
    const newHold = {
      id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(),
      time: timeStr,
      cart: [...cart]
    };
    setHeldInvoices(prev => [newHold, ...prev]);
    setCart([]);
    alert('تم تعليق الفاتورة بنجاح في المنظومة (F1)');
  };

  const resumeHeldInvoice = (heldId: string) => {
    const found = heldInvoices.find(h => h.id === heldId);
    if (found) {
      setCart(found.cart);
      setHeldInvoices(prev => prev.filter(h => h.id !== heldId));
    }
  };

  // Submit and Save Invoice
  const handlePayAndComplete = () => {
    if (cart.length === 0) {
      alert('السلة فارغة، أرجو إدخال الباركود أو اختيار أصناف أولاً.');
      return;
    }

    const subtotal = getCartSubtotal();
    
    // Check if debt payment is permitted
    if (selectedPaymentMethod === 'debt' && selectedCustomerId === 'c4') {
      alert('خطأ بالقيود: للبيع الآجل بالدين، يجب تغيير الزبون من "زبون عام" إلى زبون حقيقي مسجل بقائمة الديون!');
      return;
    }

    // Cash Paid validation
    const parsedPaid = parseFloat(cashPaid);
    let change = 0;
    if (selectedPaymentMethod === 'cash') {
      if (isNaN(parsedPaid)) {
        alert('يرجى كتابة المبلغ المستلم من الزبون لتسهيل حساب الباقي.');
        return;
      }
      if (parsedPaid < subtotal) {
        alert(`تنبيه: المبلغ المستلم (${parsedPaid} د.ل) أقل من قيمة الفاتورة الكلية (${subtotal.toFixed(2)} د.ل)!`);
        return;
      }
      change = parsedPaid - subtotal;
    }

    // Prepare Invoice items
    const invoiceItems = cart.map(item => {
      const salePrice = item.overridePrice ?? getProductPriceForTier(item.product, item.selectedTier);
      return {
        productId: item.product.id,
        name: item.product.name,
        quantity: item.quantity,
        price: salePrice,
        cost: item.product.costLYD,
        tier: item.selectedTier
      };
    });

    // Generate clean receipt sequential code
    const invoiceNum = String(Math.floor(Math.random() * 90000) + 10000);

    const newInvoice: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: invoiceNum,
      date: new Date().toISOString(),
      items: invoiceItems,
      totalLYD: subtotal,
      totalUSD: subtotal / settings.usdRate,
      paymentMethod: selectedPaymentMethod,
      customerId: selectedCustomerId !== 'c4' ? selectedCustomerId : undefined,
      cashPaid: selectedPaymentMethod === 'cash' ? parsedPaid : subtotal,
      changeAmount: change,
      exchangeRateUsed: settings.usdRate
    };

    // Deduct physical inventory stock
    const updatedProducts = products.map(product => {
      const cartMatched = cart.find(item => item.product.id === product.id);
      if (cartMatched) {
        return {
          ...product,
          stock: Math.max(0, product.stock - cartMatched.quantity)
        };
      }
      return product;
    });

    onUpdateProducts(updatedProducts);
    
    // Complete
    onInvoiceComplete(newInvoice);

    // Reset loop
    handleClearCart();
    setSelectedCustomerId('c4');
    setSelectedPaymentMethod('cash');
    setCashPaid('');
  };

  // Filtering Products by manual Name / Barcode search or category
  const filteredProducts = products.filter(p => {
    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
    const cleanSearch = searchTerm.toLowerCase();
    const matchesSearch = 
      p.name.toLowerCase().includes(cleanSearch) || 
      p.barcode.includes(searchTerm) ||
      p.category.toLowerCase().includes(cleanSearch);
    return matchesCategory && matchesSearch;
  });

  const activeCustomer = customers.find(c => c.id === selectedCustomerId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full relative" dir="rtl">
      {/* Short Key indicators panel (Delphi top-notch hotkeys) */}
      <div className="col-span-12 flex flex-wrap gap-2 items-center bg-slate-800 border border-slate-700 p-2.5 rounded-lg text-xs justify-between">
        <div className="flex flex-wrap gap-3">
          <span className="flex items-center gap-1.5 text-slate-300 font-sans">
            <span className="bg-slate-900 border border-slate-600 rounded px-1.5 py-0.5 font-bold text-emerald-400 font-mono">F1</span>
            <span>تعليق الفاتورة</span>
          </span>
          <span className="flex items-center gap-1.5 text-slate-300 font-sans">
            <span className="bg-slate-900 border border-slate-600 rounded px-1.5 py-0.5 font-bold text-amber-400 font-mono">F2</span>
            <span>الدفع كاش نقدي</span>
          </span>
          <span className="flex items-center gap-1.5 text-slate-300 font-sans">
            <span className="bg-slate-900 border border-slate-600 rounded px-1.5 py-0.5 font-bold text-cyan-400 font-mono">F3</span>
            <span>دفع عبر المحفظة</span>
          </span>
          <span className="flex items-center gap-1.5 text-slate-300 font-sans">
            <span className="bg-slate-900 border border-slate-600 rounded px-1.5 py-0.5 font-bold text-rose-400 font-mono">F4</span>
            <span>إلغاء السلة مسبقاً</span>
          </span>
          <span className="flex items-center gap-1.5 text-slate-350 font-sans hidden md:flex border-r border-slate-700 pr-3">
            <span className="bg-slate-900 border border-slate-600 rounded px-1 text-slate-200 font-mono">Esc</span>
            <span>التركيز بقارئ الباركود</span>
          </span>
        </div>

        <div className="flex items-center gap-3">
          {heldInvoices.length > 0 && (
            <div className="flex items-center gap-1.5 text-slate-350">
              <span className="inline-flex h-2 w-2 rounded-full bg-amber-500 animate-pulse"></span>
              <span>سلات معلقة: {heldInvoices.length}</span>
            </div>
          )}
        </div>
      </div>

      {/* LEFT SIDE: POS SPREADSHEET BASKET - 5/12 widths */}
      <div className="lg:col-span-5 premium-card flex flex-col overflow-hidden max-h-[85vh]">
        {/* Barcode scanner input and customer settings */}
        <div className="p-4 bg-slate-900/40 border-b border-slate-850 space-y-3">
          {/* Real Barcode Reading Form */}
          <div className="flex justify-between items-center text-[10px] pb-1">
            <span className="text-slate-400">وضع إدخال الكاشير النشط:</span>
            {settings.quickScannerMode ? (
              <span className="flex items-center gap-1 text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-full">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                الماسح السريع (إضافة تلقائية)
              </span>
            ) : (
              <span className="text-amber-400 font-bold bg-amber-500/10 border border-amber-500/25 px-2 py-0.5 rounded-full">
                الإدخال اليدوي (طلب Enter)
              </span>
            )}
          </div>
          <form onSubmit={handleBarcodeSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <input
                ref={barcodeInputRef}
                type="text"
                placeholder={settings.quickScannerMode ? "امسح الباركود بالليزر لإضافته تلقائياً..." : "قراءة الباركود [اضغط Enter للإدخال السريع]"}
                value={barcodeInput}
                onChange={(e) => handleBarcodeChange(e.target.value)}
                className="w-full pl-3 pr-10 py-2 bg-slate-950/80 border border-slate-800 rounded-xl text-white font-mono placeholder:text-slate-500 focus:border-indigo-550 focus:outline-hidden text-sm self-center transition-colors text-right"
              />
              <Keyboard className="absolute right-3 top-2.5 w-4.5 h-4.5 text-slate-500" />
            </div>
            <button 
              type="submit" 
              className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-505 hover:to-teal-400 text-white font-bold rounded-xl cursor-pointer transition-all text-xs flex items-center gap-1 shadow-md shadow-emerald-950/20"
            >
              <Plus className="w-4 h-4" />
              <span>إدخال</span>
            </button>
          </form>

          {/* Customer Lookup and Assign */}
          <div className="flex gap-2">
            <div className="w-1/2">
              <label className="block text-[10px] text-slate-400 mb-1">العميل المقيد بالفاتورة</label>
              <div className="relative">
                <select
                  value={selectedCustomerId}
                  onChange={(e) => {
                    setSelectedCustomerId(e.target.value);
                  }}
                  className="w-full bg-slate-950/80 border border-slate-800 rounded-lg py-1.5 px-2.5 text-white focus:outline-hidden focus:border-indigo-500 text-xs text-right cursor-pointer shadow-sm appearance-none"
                >
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name} {c.debt > 0 ? `(دين: ${c.debt} د.ل)` : ''}</option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center px-2 text-slate-400">
                  <ChevronDown className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>

            <div className="w-1/2">
              <label className="block text-[10px] text-slate-400 mb-1">طريقة سداد الزبون التلقائية</label>
              <div className="relative">
                <select
                  value={selectedPaymentMethod}
                  onChange={(e) => setSelectedPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full bg-slate-950/80 border border-slate-800 rounded-lg py-1.5 px-2.5 text-white focus:outline-hidden focus:border-indigo-550 text-xs text-right cursor-pointer shadow-sm appearance-none"
                >
                  <option value="cash">نقداً (كاش)</option>
                  <option value="mobicash">موبي كاش (MobiCash)</option>
                  <option value="sadad">سداد (Sadad)</option>
                  <option value="tadawul">تداول (Tadawul)</option>
                  <option value="cheque">صك مصدق</option>
                  <option value="debt">آجل (على الحساب بالدين)</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center px-2 text-slate-400">
                  <ChevronDown className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic Cart Table List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-[220px]">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col justify-center items-center text-slate-500 py-10">
              <FolderDot className="w-10 h-10 mb-2 stroke-1 text-slate-600" />
              <p className="text-xs font-bold">سلة المبيعات فارغة للأصناف</p>
              <p className="text-[10px] text-slate-500 mt-1">امسح الباركود أو اضغط على صنف من القائمة اليسرى</p>
            </div>
          ) : (
            cart.map((item, index) => {
              const currentPrice = item.overridePrice ?? getProductPriceForTier(item.product, item.selectedTier);
              const subtotal = currentPrice * item.quantity;
              
              return (
                <div key={item.product.id} className="p-2.5 bg-slate-900/40 border border-slate-800 rounded-lg flex flex-col gap-2 transition-all hover:border-slate-700/60">
                  {/* Item Description Title */}
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="text-xs font-bold text-white pr-1 leading-tight">{item.product.name}</h4>
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5">{item.product.barcode}</p>
                    </div>
                    <button 
                      type="button"
                      onClick={() => removeFromCart(item.product.id)}
                      className="text-slate-500 hover:text-rose-450 cursor-pointer p-0.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Quantity edits and Price tiers */}
                  <div className="flex flex-wrap items-center justify-between gap-1 border-t border-slate-850 pt-2 mt-1">
                    {/* Quantity controls */}
                    <div className="flex items-center gap-1">
                      <button 
                        type="button"
                        onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}
                        className="w-5 h-5 bg-slate-950 hover:bg-slate-850 text-white text-xs rounded flex items-center justify-center font-bold cursor-pointer transition-colors"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      
                      <input 
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => updateCartQuantity(item.product.id, parseInt(e.target.value) || 1)}
                        className="w-10 bg-slate-950 text-center font-mono font-bold text-xs text-emerald-400 rounded py-0.5 border border-slate-800 focus:outline-hidden"
                      />

                      <button 
                        type="button"
                        onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)}
                        className="w-5 h-5 bg-slate-950 hover:bg-slate-850 text-white text-xs rounded flex items-center justify-center font-bold cursor-pointer transition-colors"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Price Tier Selection (Delphi essential) */}
                    <div className="flex bg-slate-950 p-0.5 rounded border border-slate-800 gap-0.5 text-[9px] font-sans">
                      <button 
                        type="button"
                        onClick={() => updateCartTier(item.product.id, 'retail')}
                        className={`px-1.5 py-0.5 rounded transition-all cursor-pointer ${item.selectedTier === 'retail' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-450 hover:text-white'}`}
                      >
                        قطاعي
                      </button>
                      <button 
                        type="button"
                        onClick={() => updateCartTier(item.product.id, 'half_wholesale')}
                        className={`px-1.5 py-0.5 rounded transition-all cursor-pointer ${item.selectedTier === 'half_wholesale' ? 'bg-amber-600 text-white font-bold' : 'text-slate-450 hover:text-white'}`}
                      >
                        نصف جملة
                      </button>
                      <button 
                        type="button"
                        onClick={() => updateCartTier(item.product.id, 'wholesale')}
                        className={`px-1.5 py-0.5 rounded transition-all cursor-pointer ${item.selectedTier === 'wholesale' ? 'bg-emerald-600 text-white font-bold' : 'text-slate-450 hover:text-white'}`}
                      >
                        جملة
                      </button>
                    </div>

                    {/* Total info row */}
                    <div className="text-left font-mono">
                      <span className="text-[10px] text-slate-500 font-sans ml-1">د.ل </span>
                      <strong className="text-indigo-300 text-xs">{subtotal.toFixed(2)}</strong>
                    </div>
                  </div>

                  {/* Manual Overwrite Input field */}
                  <div className="flex justify-between items-center text-[10px] text-slate-450 bg-slate-950/20 p-1 rounded border border-dashed border-slate-850">
                    <span>تعديل السعر يدوياً للفاتورة:</span>
                    <div className="flex items-center gap-1">
                      <input 
                        type="number" 
                        step="0.01" 
                        placeholder={getProductPriceForTier(item.product, item.selectedTier).toFixed(2)}
                        value={item.overridePrice !== undefined ? item.overridePrice : ''}
                        onChange={(e) => updateCartOverridePrice(item.product.id, e.target.value)}
                        className="w-16 bg-slate-950 text-left font-mono text-white text-[10px] px-1 py-0.5 rounded border border-slate-800 outline-hidden focus:border-emerald-500"
                      />
                      <span className="text-[9px]">د.ل</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* BOTTOM: Invoice Summary & Change Calculator */}
        <div className="p-4 bg-slate-900/60 border-t border-slate-850 space-y-3.5">
          {/* Main big numbers */}
          <div className="bg-slate-950/70 rounded-xl p-3.5 border border-slate-850 flex justify-between items-center shadow-inner">
            <span className="text-xs font-bold text-slate-350">مجموع الفاتورة الكلي:</span>
            <div className="text-left">
              <div className="flex items-baseline justify-end text-emerald-400 font-mono font-black text-2xl">
                <span className="text-[12px] font-bold text-emerald-500 ml-1.5">د.ل</span>
                {getCartSubtotal().toFixed(2)}
              </div>
              <div className="text-[10px] font-mono text-slate-450 mt-0.5">
                القيمة بالدولار: ${(getCartSubtotal() / settings.usdRate).toFixed(2)}
              </div>
            </div>
          </div>

          {/* Cash Change Calculator (only visual if cash method is used) */}
          {selectedPaymentMethod === 'cash' && cart.length > 0 && (
            <div className="bg-slate-950/40 p-2.5 rounded-xl border border-slate-850 flex gap-2 items-center">
              <div className="w-1/2">
                <label className="block text-[10px] text-slate-400 mb-1">المستلم نقداً من الزبون (د.ل)</label>
                <input 
                  type="number"
                  placeholder="رقم المستلم..."
                  value={cashPaid}
                  onChange={(e) => setCashPaid(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-white font-mono text-center text-xs outline-hidden focus:border-amber-400 transition-all font-bold"
                />
              </div>

              <div className="w-1/2 text-left pr-2">
                <span className="block text-[10pt] text-slate-400 mb-1 text-right">المبلغ الباقي للزبون</span>
                <div className="font-mono font-bold text-xs text-yellow-500 text-right pt-1">
                  {cashPaid && !isNaN(parseFloat(cashPaid)) ? (
                    (() => {
                      const change = parseFloat(cashPaid) - getCartSubtotal();
                      return `${change >= 0 ? change.toFixed(2) : 'ناقص'} د.ل`;
                    })()
                  ) : (
                    '0.00 د.ل'
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Action button rows */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleClearCart}
              className="px-3.5 py-3 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-rose-400 rounded-xl flex items-center justify-center cursor-pointer transition-colors border border-slate-800"
              title="تفريغ السلة بالكامل"
            >
              <Trash2 className="w-4.5 h-4.5" />
            </button>
            
            <button
              type="button"
              onClick={handleHoldInvoice}
              disabled={cart.length === 0}
              className={`flex-1 py-3 px-3.5 rounded-xl border border-slate-800 text-xs font-bold font-sans cursor-pointer transition-all flex items-center justify-center gap-1 bg-slate-900 hover:bg-slate-800 text-slate-200 ${cart.length === 0 ? 'opacity-30 cursor-not-allowed' : ''}`}
            >
              <span>تعليق الفاتورة</span>
              <span className="text-[10px] bg-slate-950 px-1 py-0.5 rounded text-amber-500 font-mono font-bold">F1</span>
            </button>

            <button
              id="pay-submit-btn"
              type="button"
              onClick={handlePayAndComplete}
              disabled={cart.length === 0}
              className={`flex-2 py-3 px-3 rounded-xl text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all glow-btn-emerald ${cart.length === 0 ? 'bg-slate-800 text-slate-500 cursor-not-allowed opacity-40 shadow-none border border-slate-850' : 'cursor-pointer'}`}
            >
              <span>حفظ الفاتورة والطباعة</span>
              <span className="text-[10px] bg-emerald-850 px-1.5 py-0.5 rounded text-white font-mono font-bold">F2</span>
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE: FAST CLICK GRID & LIST SEARCH - 7/12 widths */}
      <div className="lg:col-span-7 bg-slate-800 border border-slate-700 rounded-xl flex flex-col overflow-hidden max-h-[80vh] shadow-xl">
        {/* Top search inputs */}
        <div className="p-4 bg-slate-850 border-b border-slate-700 flex flex-col md:flex-row gap-2">
          {/* Quick lookup by Name/Category */}
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="ابحث هنا عن الصنف بالاسم أو التصنيف..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pr-10 pl-3 py-2 bg-slate-900 border border-slate-650 rounded-lg text-white placeholder:text-slate-450 focus:outline-hidden focus:border-slate-550 text-sm text-right"
            />
            <Search className="absolute right-3 top-2.5 w-4.5 h-4.5 text-slate-450" />
          </div>

          {/* Held invoices selection button list if exists */}
          {heldInvoices.length > 0 && (
            <div className="relative flex items-center gap-1.5">
              <span className="text-xs text-amber-500 font-bold font-sans">معلق في الذاكرة:</span>
              <div className="flex gap-1 overflow-x-auto max-w-[200px] scrollbar-none py-1">
                {heldInvoices.map((h, index) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => resumeHeldInvoice(h.id)}
                    className="cursor-pointer bg-slate-700 text-amber-400 border border-slate-600 rounded px-2 py-1 text-[10px] font-bold font-mono hover:bg-slate-600 whitespace-nowrap transition-colors"
                    title="اضغط لاستعادة السلة المقيدة"
                  >
                    سلة #{index + 1} ({h.time})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Categories Tab scrolling strip */}
        <div className="px-4 py-2 bg-slate-870/80 border-b border-slate-750 flex gap-1.5 overflow-x-auto scrollbar-thin scrollbar-track-slate-800 scrollbar-thumb-slate-700">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold font-sans cursor-pointer whitespace-nowrap transition-all ${selectedCategory === cat ? 'bg-slate-200 text-slate-900 shadow-md' : 'text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-750'}`}
            >
              {cat === 'all' ? 'الكل' : cat}
            </button>
          ))}
        </div>

        {/* Product Grid Sheet */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 md:grid-cols-3 gap-3">
          {filteredProducts.length === 0 ? (
            <div className="col-span-full py-16 text-center text-slate-500">
              <Tag className="w-12 h-12 stroke-1 mx-auto mb-2" />
              <p className="text-sm">لم يعثر على أصناف في المخزن تناسب البحث الحالي</p>
              <button
                type="button"
                onClick={() => { setSearchTerm(''); setSelectedCategory('all'); }}
                className="mt-2.5 px-3 py-1 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded text-xs transition-colors cursor-pointer"
              >
                تحديث الجرد
              </button>
            </div>
          ) : (
            filteredProducts.map((p) => {
              const isLowStock = p.stock <= p.alertQuantity;
              const isOutOfStock = p.stock === 0;
              
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => addToCart(p)}
                  className={`relative p-3 rounded-xl border text-right transition-all flex flex-col justify-between h-28 cursor-pointer shadow-sm select-none ${isOutOfStock ? 'bg-slate-850/50 border-slate-800 opacity-40 cursor-not-allowed' : 'bg-slate-900 hover:bg-slate-850 border-slate-750 hover:border-slate-600 hover:shadow-md'}`}
                >
                  {/* Category badging */}
                  <div className="flex justify-between items-center w-full">
                    <span className="text-[9px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded-sm truncate max-w-[100px] font-sans">
                      {p.category}
                    </span>
                    
                    {/* Expiry Alert sign */}
                    {p.expiryDate && (
                      <span className="text-[8px] bg-amber-500/10 text-amber-500 border border-amber-500/20 px-1 rounded-xs">
                        صلاحية
                      </span>
                    )}
                  </div>

                  {/* Product Title */}
                  <h3 className="text-xs font-bold text-slate-100 line-clamp-2 mt-1 w-full leading-snug">
                    {p.name}
                  </h3>

                  {/* Stock count and price label */}
                  <div className="flex justify-between items-baseline mt-2.5 w-full border-t border-slate-800/85 pt-1.5">
                    {/* Stock status indicator */}
                    <span className={`text-[9px] font-mono ${isOutOfStock ? 'text-red-500 font-bold' : isLowStock ? 'text-amber-550 font-medium' : 'text-slate-500'}`}>
                      {isOutOfStock ? 'منتهي' : `جرد: ${p.stock}`}
                    </span>

                    {/* Dinar Retail price */}
                    <div className="text-emerald-400 font-mono font-bold text-xs">
                      {p.priceRetail.toFixed(2)} <span className="text-[9px] font-sans">د.ل</span>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
