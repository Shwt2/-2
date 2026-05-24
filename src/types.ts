export type PriceTier = 'retail' | 'half_wholesale' | 'wholesale';

export type PaymentMethod = 'cash' | 'mobicash' | 'sadad' | 'tadawul' | 'cheque' | 'debt';

export interface Product {
  id: string;
  barcode: string;
  name: string;
  costUSD: number; // Cost in USD (popular for Libyan importers)
  costLYD: number; // Cost in Denars
  priceRetail: number; // قطاعي
  priceHalfWholesale: number; // نصف جملة
  priceWholesale: number; // جملة
  stock: number;
  alertQuantity: number;
  expiryDate?: string; // تاريخ الصلاحية
  category: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedTier: PriceTier;
  overridePrice?: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  date: string;
  items: {
    productId: string;
    name: string;
    quantity: number;
    price: number;
    cost: number;
    tier: PriceTier;
  }[];
  totalLYD: number;
  totalUSD: number;
  paymentMethod: PaymentMethod;
  customerId?: string;
  cashPaid: number;
  changeAmount: number;
  exchangeRateUsed: number;
  signatureImage?: string; // Base64 signature image for debt / credit invoice confirmation
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  debt: number; // الديون الحالية المترتبة عليه
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  debt: number; // الديون والآجال المستحقة للمورد
}

export interface SafeTransaction {
  id: string;
  date: string;
  type: 'in' | 'out';
  amount: number;
  method: PaymentMethod;
  description: string;
}

export interface SystemSettings {
  usdRate: number; // سعر صرف دولار السوق الموازي (مثال: 6.85)
  usdOfficialRate: number; // سعر الصرف الرسمي (مثال: 4.82)
  receiptHeader: string;
  receiptFooter: string;
  taxEnabled: boolean;
  taxRate: number;
  useUSDBasedPricing: boolean; // هل يتم التسعير بالدولار والتحويل للدينار؟
  quickScannerMode: boolean; // تفعيل وضع الماسح الضوئي السريع
}
