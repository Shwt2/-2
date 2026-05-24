import { Product, Customer, Supplier, Invoice, SafeTransaction, SystemSettings } from './types';

// Initial sample products based on the Libyan local market
export const INITIAL_PRODUCTS: Product[] = [
  {
    id: '1',
    barcode: '6190011002233',
    name: 'حليب النـسيم معقم 1 لتر',
    costUSD: 0.58,
    costLYD: 4.00,
    priceRetail: 5.00,
    priceHalfWholesale: 4.75,
    priceWholesale: 4.50,
    stock: 120,
    alertQuantity: 15,
    category: 'ألبان وأجبان',
    expiryDate: '2026-12-15'
  },
  {
    id: '2',
    barcode: '6210044556633',
    name: 'مكرونة بستان ليبيا 400 جرام',
    costUSD: 0.22,
    costLYD: 1.50,
    priceRetail: 2.00,
    priceHalfWholesale: 1.85,
    priceWholesale: 1.70,
    stock: 350,
    alertQuantity: 30,
    category: 'المواد الغذائية أساسية'
  },
  {
    id: '3',
    barcode: '6210777123456',
    name: 'مياه غيداء صحية 0.5 لتر',
    costUSD: 0.07,
    costLYD: 0.45,
    priceRetail: 0.75,
    priceHalfWholesale: 0.60,
    priceWholesale: 0.55,
    stock: 500,
    alertQuantity: 50,
    category: 'مشروبات ومياه'
  },
  {
    id: '4',
    barcode: '6191122334455',
    name: 'تن زليتن بلدي بالزيت 160 جرام',
    costUSD: 1.02,
    costLYD: 7.00,
    priceRetail: 8.50,
    priceHalfWholesale: 8.00,
    priceWholesale: 7.75,
    stock: 90,
    alertQuantity: 10,
    category: 'معلبات'
  },
  {
    id: '5',
    barcode: '6218001234999',
    name: 'معجون طماطم النجمة علب',
    costUSD: 0.44,
    costLYD: 3.00,
    priceRetail: 3.75,
    priceHalfWholesale: 3.50,
    priceWholesale: 3.25,
    stock: 180,
    alertQuantity: 20,
    category: 'معلبات'
  },
  {
    id: '6',
    barcode: '5201122112233',
    name: 'زيت ذرة كافية 1 لتر',
    costUSD: 1.18,
    costLYD: 8.00,
    priceRetail: 10.00,
    priceHalfWholesale: 9.50,
    priceWholesale: 9.00,
    stock: 75,
    alertQuantity: 8,
    category: 'المواد الغذائية أساسية'
  },
  {
    id: '7',
    barcode: '6210033004400',
    name: 'شاهي الغزالة الأخضر الممتاز 250 جرام',
    costUSD: 1.47,
    costLYD: 10.00,
    priceRetail: 12.50,
    priceHalfWholesale: 12.00,
    priceWholesale: 11.50,
    stock: 60,
    alertQuantity: 10,
    category: 'مشروبات ومياه'
  },
  {
    id: '8',
    barcode: '6210088112244',
    name: 'شكولاتة ريبون ليبية فاخرة',
    costUSD: 0.29,
    costLYD: 2.00,
    priceRetail: 3.00,
    priceHalfWholesale: 2.75,
    priceWholesale: 2.50,
    stock: 140,
    alertQuantity: 15,
    category: 'حلويات وبسكويت',
    expiryDate: '2026-09-01'
  }
];

// Seed data for customers and suppliers
export const INITIAL_CUSTOMERS: Customer[] = [
  { id: 'c1', name: 'أحمد الترهوني (محل قطاعي)', phone: '0911234567', debt: 154.00 },
  { id: 'c2', name: 'الحاج مصطفى الورفلي', phone: '0922345678', debt: 45.00 },
  { id: 'c3', name: 'عيادة جنزور لطب الأسنان', phone: '0917654321', debt: 890.00 },
  { id: 'c4', name: 'زبون عام (نقدي)', phone: '', debt: 0.00 }
];

export const INITIAL_SUPPLIERS: Supplier[] = [
  { id: 's1', name: 'شركة النسيم للصناعات الغذائية', phone: '0512610123', debt: 1200.00 },
  { id: 's2', name: 'مجموعة النجمة للاستيراد والتصدير', phone: '0214838382', debt: 3450.00 },
  { id: 's3', name: 'موزع غيداء للمياه المعدنية', phone: '0919998877', debt: 0.00 }
];

export const INTIAL_SETTINGS: SystemSettings = {
  usdRate: 6.85, // سعر صرف دولار السوق الموازي الشائع في المحلات
  usdOfficialRate: 4.82, // سعر صرف البنك المركزي الرسمي
  receiptHeader: 'سوبرماركت المدينة التجاري\nطرابلس - شارع عمر المختار\nهاتف: 091-0000000',
  receiptFooter: 'شكراً لزيارتكم\nالبضاعة المباعة لا ترد وتستبدل خلال 3 أيام بالوصل\nمنظومة مبيعات دلفي السريعة',
  taxEnabled: false,
  taxRate: 0,
  useUSDBasedPricing: true,
  quickScannerMode: false
};

// Simple seed for past invoices
export const INITIAL_INVOICES: Invoice[] = [
  {
    id: 'inv-debt-1',
    invoiceNumber: '00003',
    date: '2026-05-23T09:15:00Z',
    items: [
      { productId: '1', name: 'حليب النـسيم معقم 1 لتر', quantity: 10, price: 5.00, cost: 4.00, tier: 'retail' },
      { productId: '4', name: 'تن زليتن بلدي بالزيت 160 جرام', quantity: 13, price: 8.00, cost: 7.00, tier: 'retail' }
    ],
    totalLYD: 154.00,
    totalUSD: 22.48,
    paymentMethod: 'debt',
    customerId: 'c1',
    cashPaid: 0.00,
    changeAmount: 0.00,
    exchangeRateUsed: 6.85
  },
  {
    id: 'inv-debt-2',
    invoiceNumber: '00004',
    date: '2026-05-22T11:30:00Z',
    items: [
      { productId: '1', name: 'حليب النـسيم معقم 1 لتر', quantity: 9, price: 5.00, cost: 4.00, tier: 'retail' }
    ],
    totalLYD: 45.00,
    totalUSD: 6.57,
    paymentMethod: 'debt',
    customerId: 'c2',
    cashPaid: 0.00,
    changeAmount: 0.00,
    exchangeRateUsed: 6.85
  },
  {
    id: 'inv-debt-3',
    invoiceNumber: '00005',
    date: '2026-05-20T16:45:00Z',
    items: [
      { productId: '6', name: 'زيت ذرة كافية 1 لتر', quantity: 89, price: 10.00, cost: 8.00, tier: 'retail' }
    ],
    totalLYD: 890.00,
    totalUSD: 129.93,
    paymentMethod: 'debt',
    customerId: 'c3',
    cashPaid: 0.00,
    changeAmount: 0.00,
    exchangeRateUsed: 6.85
  },
  {
    id: 'inv-1',
    invoiceNumber: '00001',
    date: '2026-05-24T10:30:00Z',
    items: [
      { productId: '1', name: 'حليب النـسيم معقم 1 لتر', quantity: 3, price: 5.00, cost: 4.00, tier: 'retail' },
      { productId: '2', name: 'مكرونة بستان ليبيا 400 جرام', quantity: 5, price: 2.00, cost: 1.50, tier: 'retail' }
    ],
    totalLYD: 25.00,
    totalUSD: 3.65,
    paymentMethod: 'cash',
    cashPaid: 30.00,
    changeAmount: 5.00,
    exchangeRateUsed: 6.85
  },
  {
    id: 'inv-2',
    invoiceNumber: '00002',
    date: '2026-05-24T14:15:00Z',
    items: [
      { productId: '4', name: 'تن زليتن بلدي بالزيت 160 جرام', quantity: 10, price: 8.00, cost: 7.00, tier: 'half_wholesale' }
    ],
    totalLYD: 80.00,
    totalUSD: 11.68,
    paymentMethod: 'mobicash',
    cashPaid: 80.00,
    changeAmount: 0.00,
    exchangeRateUsed: 6.85
  }
];

// Initial archived invoices representing older cleared log records
export const INITIAL_ARCHIVED_INVOICES: Invoice[] = [
  {
    id: 'arch-1',
    invoiceNumber: '00001-A',
    date: '2026-05-10T11:45:00Z',
    items: [
      { productId: '1', name: 'حليب النـسيم معقم 1 لتر', quantity: 20, price: 5.00, cost: 4.00, tier: 'retail' },
      { productId: '5', name: 'معجون طماطم النجمة علب', quantity: 15, price: 3.75, cost: 3.00, tier: 'retail' }
    ],
    totalLYD: 156.25,
    totalUSD: 22.81,
    paymentMethod: 'cash',
    cashPaid: 200.00,
    changeAmount: 43.75,
    exchangeRateUsed: 6.85
  },
  {
    id: 'arch-2',
    invoiceNumber: '00002-A',
    date: '2026-05-12T19:30:00Z',
    items: [
      { productId: '7', name: 'شاهي الغزالة الأخضر الممتاز 250 جرام', quantity: 5, price: 12.50, cost: 10.00, tier: 'retail' }
    ],
    totalLYD: 62.50,
    totalUSD: 9.12,
    paymentMethod: 'sadad',
    cashPaid: 62.50,
    changeAmount: 0.00,
    exchangeRateUsed: 6.85
  },
  {
    id: 'arch-3',
    invoiceNumber: '00003-A',
    date: '2026-05-15T15:10:00Z',
    items: [
      { productId: '2', name: 'مكرونة بستان ليبيا 400 جرام', quantity: 100, price: 1.70, cost: 1.50, tier: 'wholesale' },
      { productId: '6', name: 'زيت ذرة كافية 1 لتر', quantity: 24, price: 9.00, cost: 8.00, tier: 'wholesale' }
    ],
    totalLYD: 386.00,
    totalUSD: 56.35,
    paymentMethod: 'cheque',
    customerId: 'c1',
    cashPaid: 386.00,
    changeAmount: 0.00,
    exchangeRateUsed: 6.85
  },
  {
    id: 'arch-4',
    invoiceNumber: '00004-A',
    date: '2026-05-18T22:05:00Z',
    items: [
      { productId: '8', name: 'شكولاتة ريبون ليبية فاخرة', quantity: 12, price: 3.00, cost: 2.00, tier: 'retail' }
    ],
    totalLYD: 36.00,
    totalUSD: 5.25,
    paymentMethod: 'cash',
    cashPaid: 40.00,
    changeAmount: 4.00,
    exchangeRateUsed: 6.85
  }
];

// Helper to save/load from LocalStorage
export const getLocalStorageData = <T>(key: string, defaultValue: T): T => {
  const data = localStorage.getItem(`delphi_pos_${key}`);
  if (data) {
    try {
      return JSON.parse(data) as T;
    } catch (e) {
      console.error(`Error parsing LocalStorage key: ${key}`, e);
    }
  }
  return defaultValue;
};

export const saveLocalStorageData = <T>(key: string, data: T): void => {
  localStorage.setItem(`delphi_pos_${key}`, JSON.stringify(data));
};
