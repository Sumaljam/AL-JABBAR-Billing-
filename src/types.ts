export type ProductSize = '20ml' | '30ml' | '50ml' | '100ml' | 'combo';

export interface Fragrance {
  id: string;
  number: number;
  name: string;
  originalBrand?: string;
  category: string;
  gender: 'Unisex' | 'Men' | 'Women';
  stock: {
    '20ml': number;
    '30ml': number;
    '50ml': number;
    '100ml': number;
  };
  description?: string;
  isPopular?: boolean;
}

export interface ComboOffer {
  id: string;
  title: string;
  summary: string;
  price: number;
  freeDelivery: boolean;
  standardDeliveryCost: number; // 0 or 150
  slots: {
    size: '20ml' | '30ml' | '50ml' | '100ml';
    label: string;
  }[];
  isTopRecommended?: boolean;
}

export interface OrderItem {
  id: string;
  fragranceId: string;
  fragranceName: string;
  size: ProductSize;
  unitPrice: number; // MRP inclusive of GST
  quantity: number;
  taxableAmount: number; // Price without 18% GST
  cgstAmount: number;    // 9% CGST
  sgstAmount: number;    // 9% SGST
  totalAmount: number;   // Unit Price * Quantity
  comboDetails?: {
    comboId: string;
    comboTitle: string;
    bottles: {
      slotLabel: string;
      size: string;
      fragranceName: string;
    }[];
  };
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  pincode?: string;
  notes?: string;
  totalSpent: number;
  totalOrders: number;
  lastOrderDate: string;
  createdAt: string;
}

export type DeliveryType = 'free' | 'standard' | 'express' | 'pickup' | 'custom';
export type PaymentMethod = 'cash' | 'upi' | 'card' | 'bank_transfer' | 'credit';
export type PaymentStatus = 'paid' | 'pending' | 'partially_paid';

export interface Invoice {
  id: string;
  invoiceNumber: string; // e.g. AJF-2026-0001
  customerId?: string;
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  customerCity?: string;
  customerPincode?: string;
  items: OrderItem[];
  subtotalTaxable: number;
  cgstTotal: number;
  sgstTotal: number;
  gstTotal: number;
  subtotalWithTax: number;
  discountType: 'flat' | 'percentage';
  discountValue: number;
  discountAmount: number;
  deliveryType: DeliveryType;
  deliveryCharge: number;
  grandTotal: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  notes?: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  createdAt: string; // ISO
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  taglineSecondary: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  gstin: string;
  upiId: string;
  upiName: string;
  invoicePrefix: string;
  nextInvoiceNumber: number;
  disclaimer: string;
  standardDeliveryFee: number;
  expressDeliveryFee: number;
  freeDeliveryThreshold: number;
  enableEncryption: boolean;
  encryptionKeyHint: string;
}

export type ActiveTab = 'pos' | 'invoices' | 'customers' | 'inventory' | 'analytics' | 'settings';
