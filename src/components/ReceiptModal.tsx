import React, { useState, useRef, useEffect } from 'react';
import { Invoice, Customer, SystemSettings } from '../types';
import { Printer, X, Download, PenTool, Trash2, Check, RotateCcw } from 'lucide-react';

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: Invoice | null;
  customer?: Customer | null;
  settings: SystemSettings;
  onUpdateInvoice?: (updatedInvoice: Invoice) => void;
}

export default function ReceiptModal({ isOpen, onClose, invoice, customer, settings, onUpdateInvoice }: ReceiptModalProps) {
  if (!isOpen || !invoice) return null;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);

  // Clear drawing canvas state on invoice shift Or load
  useEffect(() => {
    setHasDrawn(false);
    setIsDrawing(false);
  }, [invoice?.id]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(invoice, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `receipt-${invoice.invoiceNumber}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Format Date in a clean way
  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleString('ar-LY', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      });
    } catch (e) {
      return isoString;
    }
  };

  const getPaymentMethodLabel = (method: string) => {
    switch (method) {
      case 'cash': return 'نقدي (كاش)';
      case 'mobicash': return 'موبي كاش';
      case 'sadad': return 'سداد';
      case 'tadawul': return 'تداول';
      case 'cheque': return 'صك مصدق';
      case 'debt': return 'آجل (دين على الحساب)';
      default: return method;
    }
  };

  // Safe scaled canvas drawing calculations
  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    
    const clientX = 'touches' in e 
      ? (e.touches[0]?.clientX ?? 0)
      : e.clientX;
    const clientY = 'touches' in e 
      ? (e.touches[0]?.clientY ?? 0)
      : e.clientY;

    const xInCanvas = clientX - rect.left;
    const yInCanvas = clientY - rect.top;

    return {
      x: xInCanvas * (canvas.width / rect.width),
      y: yInCanvas * (canvas.height / rect.height)
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (e.cancelable) {
      e.preventDefault();
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = '#1e293b'; // Ink dark styled signature output
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const { x, y } = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    if (e.cancelable) {
      e.preventDefault();
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasDrawn(true);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const saveSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!hasDrawn) {
      alert('الرجاء رسم توقيع الزبون أولاً في مساحة لوحة التوقيع.');
      return;
    }
    const base64 = canvas.toDataURL('image/png');
    onUpdateInvoice?.({
      ...invoice,
      signatureImage: base64
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto font-sans text-right" dir="rtl">
      <div className="bg-slate-800 border border-slate-700 rounded-xl shadow-2xl max-w-md w-full overflow-hidden flex flex-col my-8">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-700 bg-slate-800 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <h3 className="text-lg font-bold text-white">معاينة واجهة الفاتورة الكاشير</h3>
          </div>
          <button 
            type="button" 
            onClick={onClose} 
            className="text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
 
        {/* Scrollable Receipt Container */}
        <div className="p-6 bg-slate-900/40 flex-1 overflow-y-auto max-h-[70vh]">
          
          {/* Customer Signature Pad (For Debt Invoices Only) */}
          {invoice.paymentMethod === 'debt' && (
            <div className="mb-5 bg-slate-850 border border-slate-700 rounded-xl p-4 text-right space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5 font-sans">
                  <PenTool className="w-4 h-4 text-amber-400" />
                  <span>تأكيد المبيعات بالآجل (توقيع الزبون للذمة)</span>
                </span>
                
                {invoice.signatureImage ? (
                  <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                    <Check className="w-3" />
                    تم التوقيع والحفظ
                  </span>
                ) : (
                  <span className="text-[10px] font-bold text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2.5 py-0.5 rounded-full animate-pulse">
                    مطلوب توقيع العميل
                  </span>
                )}
              </div>
              
              <p className="text-[10px] text-slate-400 leading-relaxed font-sans">
                يرجى جعل الزبون يوقع بلمس الشاشة أو سحب الماوس في المربع البرتقالي بالأسفل كإقرار بمبلغ الدين المترتب عليه ({invoice.totalLYD.toFixed(2)} د.ل).
              </p>

              {invoice.signatureImage ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-center p-3 bg-white rounded-lg border border-slate-200">
                    <img 
                      src={invoice.signatureImage} 
                      alt="التوقيع المحفوظ" 
                      className="max-h-20 object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm('هل تود إلغاء التوقيع الحالي وإعادة رسم توقيع جديد للزبون؟')) {
                        onUpdateInvoice?.({ ...invoice, signatureImage: undefined });
                      }
                    }}
                    className="w-full py-1.5 text-[10px] font-bold text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-md transition-all cursor-pointer flex items-center justify-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>تعديل وإعادة التوقيع</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="relative">
                    <canvas
                      ref={canvasRef}
                      width={400}
                      height={140}
                      onMouseDown={startDrawing}
                      onMouseMove={draw}
                      onMouseUp={stopDrawing}
                      onMouseLeave={stopDrawing}
                      onTouchStart={startDrawing}
                      onTouchMove={draw}
                      onTouchEnd={stopDrawing}
                      className="w-full h-32 bg-amber-50 rounded-lg touch-none cursor-crosshair border border-amber-250 bg-[radial-gradient(#fed7aa_1.5px,transparent_1.5px)] [background-size:20px_20px]"
                    />
                    <div className="absolute left-2.5 bottom-2 bg-slate-800/80 px-2 py-0.5 rounded text-[9px] text-amber-200 pointer-events-none font-sans">
                      ارسم توقيعك هنا
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={clearCanvas}
                      className="flex-1 py-1.5 text-[10px] font-bold text-slate-400 hover:text-white bg-slate-900 border border-slate-700 rounded-md transition-all cursor-pointer flex items-center justify-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>تفريغ المساحة</span>
                    </button>
                    
                    <button
                      type="button"
                      onClick={saveSignature}
                      className="flex-1 py-1.5 text-[10px] font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-md transition-all cursor-pointer flex items-center justify-center gap-1 shadow-md shadow-indigo-600/10"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>اعتماد التوقيع المالي</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Print Ready Thermal Sheet (80mm styled mockup) */}
          <div 
            id="print-receipt-section"
            className="w-[76mm] mx-auto bg-white text-slate-950 p-4 border border-slate-300 shadow-lg font-mono text-xs leading-relaxed select-text"
          >
            {/* Header / Store details */}
            <div className="text-center border-b border-slate-400 border-dashed pb-3 mb-3">
              <h2 className="text-sm font-bold tracking-tight text-black whitespace-pre-line">{settings.receiptHeader}</h2>
              <p className="mt-1 text-[10px] text-slate-600">منظومة مبيعات دلفي السحابية</p>
            </div>

            {/* Invoice metadata */}
            <div className="space-y-1 pb-2 border-b border-slate-400 border-dashed mb-2 text-[11px] text-slate-800">
              <div className="flex justify-between">
                <span>رقم الفاتورة:</span>
                <span className="font-bold text-black font-mono">{invoice.invoiceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>تاريخ البيع:</span>
                <span className="font-mono">{formatDate(invoice.date)}</span>
              </div>
              <div className="flex justify-between">
                <span>طريقة الدفع:</span>
                <span className="font-bold text-black">{getPaymentMethodLabel(invoice.paymentMethod)}</span>
              </div>
              {customer && (
                <div className="flex justify-between border-t border-slate-200 pt-1 mt-1 font-sans">
                  <span>الزبون المقيد:</span>
                  <span className="font-bold text-black">{customer.name}</span>
                </div>
              )}
              {customer && invoice.paymentMethod === 'debt' && (
                <div className="flex justify-between font-sans text-red-700">
                  <span>الرصيد الآجل السابق:</span>
                  <span>{(customer.debt - invoice.totalLYD).toFixed(2)} د.ل</span>
                </div>
              )}
            </div>

            {/* Items Table */}
            <div className="pb-2 border-b border-slate-400 border-dashed mb-2">
              <div className="flex justify-between text-black font-bold pb-1 text-[11px] border-b border-slate-300">
                <span className="w-2/5 text-right">الصنف</span>
                <span className="w-1/5 text-center font-mono">الكمية</span>
                <span className="w-1/5 text-left font-mono">السعر</span>
                <span className="w-1/5 text-left font-mono">الإجمالي</span>
              </div>
              <div className="divide-y divide-slate-100 mt-1">
                {invoice.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between py-1.5 text-[11px] text-slate-900">
                     <span className="w-2/5 font-sans leading-tight pl-1 font-medium">{item.name}</span>
                    <span className="w-1/5 text-center font-mono">{item.quantity}</span>
                    <span className="w-1/5 text-left font-mono">{item.price.toFixed(2)}</span>
                    <span className="w-1/5 text-left font-mono">{(item.quantity * item.price).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Financial Totals */}
            <div className="space-y-1 pb-3 border-b border-slate-400 border-dashed mb-3">
              <div className="flex justify-between text-xs font-bold text-black">
                <span>إجمالي الفاتورة:</span>
                <span className="font-mono">{invoice.totalLYD.toFixed(2)} د.ل</span>
              </div>
              
              {settings.useUSDBasedPricing && (
                <div className="flex justify-between text-[10px] text-slate-600 font-mono">
                  <span>القيمة المقابلة بالدولار:</span>
                  <span>${invoice.totalUSD.toFixed(2)}</span>
                </div>
              )}

              {invoice.paymentMethod === 'cash' && (
                <>
                  <div className="flex justify-between text-[10px] text-slate-700">
                    <span>المدفوع نقداً:</span>
                    <span className="font-mono">{invoice.cashPaid.toFixed(2)} د.ل</span>
                  </div>
                  <div className="flex justify-between text-[11px] font-bold text-emerald-800">
                    <span>الباقي (المرجع):</span>
                    <span className="font-mono">{invoice.changeAmount.toFixed(2)} د.ل</span>
                  </div>
                </>
              )}

              {customer && invoice.paymentMethod === 'debt' && (
                <div className="flex justify-between text-[11px] font-bold text-red-800 border-t border-slate-200 pt-1">
                  <span>إجمالي الدين الجديد:</span>
                  <span className="font-mono">{customer.debt.toFixed(2)} د.ل</span>
                </div>
              )}
            </div>

            {/* Render Saved Signature Image Direct in Paper receipt for thermal printing */}
            {invoice.signatureImage && (
              <div className="border-t border-slate-300 border-dashed pt-2.5 mb-3 text-center text-xs font-sans">
                <span className="text-[10px] font-bold text-slate-950 block mb-1">توقيع المقر وإثبات الاستلام:</span>
                <div className="p-1.5 bg-slate-50 border border-slate-300/80 rounded inline-block">
                  <img 
                    src={invoice.signatureImage} 
                    alt="توقيع تأكيدي" 
                    className="max-h-12 object-contain"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>
            )}

            {/* Receipt Footer / Policy */}
            <div className="text-center space-y-2">
              <p className="text-[10px] text-slate-700 whitespace-pre-line leading-relaxed font-sans">
                {settings.receiptFooter}
              </p>
              
              {/* Dummy Barcode Simulation */}
              <div className="flex flex-col items-center justify-center pt-2 select-none">
                <div className="flex gap-[1.5px] h-8 bg-black p-1">
                  <div className="w-[1.5px] bg-white h-full"></div>
                  <div className="w-[2.5px] bg-black h-full"></div>
                  <div className="w-[1px] bg-black h-full"></div>
                  <div className="w-[1.5px] bg-white h-full"></div>
                  <div className="w-[3px] bg-black h-full"></div>
                  <div className="w-[1.5px] bg-white h-full"></div>
                  <div className="w-[1px] bg-black h-full"></div>
                  <div className="w-[2px] bg-black h-full"></div>
                  <div className="w-[1.5px] bg-white h-full"></div>
                  <div className="w-[3px] bg-black h-full"></div>
                  <div className="w-[1px] bg-black h-full"></div>
                </div>
                <span className="font-mono text-[9px] text-slate-800 mt-0.5">*{invoice.invoiceNumber}*</span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="p-4 bg-slate-850 border-t border-slate-700 flex flex-col sm:flex-row gap-2 shrink-0">
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg flex items-center justify-center gap-2 font-bold cursor-pointer transition-colors text-sm"
          >
            <Printer className="w-4 h-4" />
            <span>طباعة الفاتورة حرارياً</span>
          </button>
          
          <button
            type="button"
            onClick={handleExportJSON}
            className="py-2.5 px-4 bg-slate-700 hover:bg-slate-600 text-white rounded-lg flex items-center justify-center gap-2 cursor-pointer transition-colors text-sm"
            title="تحميل كملف سند رقمي"
          >
            <Download className="w-4 h-4" />
            <span>تفاصيل رقمية JSON</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-4 bg-slate-800 hover:bg-slate-755 text-slate-200 rounded-lg cursor-pointer transition-colors text-sm border border-slate-700"
          >
            إغلاق المعاينة
          </button>
        </div>
      </div>
    </div>
  );
}
