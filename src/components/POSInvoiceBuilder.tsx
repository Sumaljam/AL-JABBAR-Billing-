import React, { useState, useEffect } from 'react';
import { Customer, DeliveryType, Fragrance, Invoice, OrderItem, PaymentMethod, PaymentStatus, ProductSize, StoreSettings } from '../types';
import { SIZE_PRICES } from '../data/catalog';
import { calculateItemTax, calculateInvoiceTotals, formatCurrency } from '../utils/taxCalculator';
import { db } from '../utils/cryptoStorage';
import { openWhatsAppShare } from '../utils/whatsappHelper';
import { generateInvoicePDF } from '../utils/pdfGenerator';
import { googleSheetsService } from '../utils/googleSheetsService';
import { ComboSelectorModal } from './ComboSelectorModal';
import confetti from 'canvas-confetti';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Phone,
  User,
  MapPin,
  Sparkles,
  Gift,
  Share2,
  Download,
  Printer,
  Save,
  CheckCircle2,
  Truck,
  CreditCard,
  Percent,
  RefreshCw,
  Clock,
  Eye,
  AlertCircle
} from 'lucide-react';

interface POSInvoiceBuilderProps {
  fragrances: Fragrance[];
  customers: Customer[];
  settings: StoreSettings;
  onInvoiceCreated: (invoice: Invoice) => void;
  onViewInvoicePreview: (invoice: Invoice) => void;
}

export const POSInvoiceBuilder: React.FC<POSInvoiceBuilderProps> = ({
  fragrances,
  customers,
  settings,
  onInvoiceCreated,
  onViewInvoicePreview,
}) => {
  // Customer State
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerCity, setCustomerCity] = useState('');
  const [customerPincode, setCustomerPincode] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | undefined>(undefined);
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState(false);

  // Cart State
  const [items, setItems] = useState<OrderItem[]>([]);
  const [discountType, setDiscountType] = useState<'flat' | 'percentage'>('flat');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('free');
  const [customDeliveryFee, setCustomDeliveryFee] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('paid');

  // Filter & Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [isComboModalOpen, setIsComboModalOpen] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Dynamic Categories list
  const defaultCategories = ['Fresh', 'Oud', 'Gourmand', 'Floral', 'Woody', 'Oriental', 'Citrus', 'Aromatic'];
  const dynamicCategories = Array.from(
    new Set([...defaultCategories, ...fragrances.map(f => f.category).filter(Boolean)])
  );
  const categories = ['All', 'Popular', ...dynamicCategories];

  // Phone suggestion filtering
  const matchingCustomers = customers.filter(c => {
    if (!customerPhone && !customerName) return false;
    const phoneMatch = customerPhone && c.phone.includes(customerPhone.trim());
    const nameMatch = customerName && c.name.toLowerCase().includes(customerName.toLowerCase().trim());
    return phoneMatch || nameMatch;
  }).slice(0, 4);

  const handleSelectCustomer = (c: Customer) => {
    setSelectedCustomerId(c.id);
    setCustomerName(c.name);
    setCustomerPhone(c.phone);
    if (c.address) setCustomerAddress(c.address);
    if (c.city) setCustomerCity(c.city);
    if (c.pincode) setCustomerPincode(c.pincode);
    setShowCustomerSuggestions(false);
  };

  // Determine delivery charge
  let currentDeliveryCharge = 0;
  if (deliveryType === 'standard') {
    currentDeliveryCharge = settings.standardDeliveryFee || 150;
  } else if (deliveryType === 'express') {
    currentDeliveryCharge = settings.expressDeliveryFee || 298;
  } else if (deliveryType === 'custom') {
    currentDeliveryCharge = customDeliveryFee;
  } else {
    currentDeliveryCharge = 0; // free or pickup
  }

  // Calculate live totals
  const totals = calculateInvoiceTotals(items, discountType, discountValue, currentDeliveryCharge);

  // Add standard fragrance size to cart
  const handleAddSize = (fragrance: Fragrance, size: '20ml' | '30ml' | '50ml' | '100ml') => {
    const sizeConfig = SIZE_PRICES[size];
    const unitPrice = sizeConfig.price;
    const existingIndex = items.findIndex(i => i.fragranceId === fragrance.id && i.size === size);

    if (existingIndex >= 0) {
      const existing = items[existingIndex];
      const newQty = existing.quantity + 1;
      const tax = calculateItemTax(unitPrice, newQty);
      const updated = [...items];
      updated[existingIndex] = {
        ...existing,
        quantity: newQty,
        taxableAmount: tax.taxableAmount,
        cgstAmount: tax.cgstAmount,
        sgstAmount: tax.sgstAmount,
        totalAmount: tax.totalAmount,
      };
      setItems(updated);
    } else {
      const tax = calculateItemTax(unitPrice, 1);
      const newItem: OrderItem = {
        id: 'item-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
        fragranceId: fragrance.id,
        fragranceName: `${fragrance.number}. ${fragrance.name}`,
        size: size,
        unitPrice: unitPrice,
        quantity: 1,
        taxableAmount: tax.taxableAmount,
        cgstAmount: tax.cgstAmount,
        sgstAmount: tax.sgstAmount,
        totalAmount: tax.totalAmount,
      };
      setItems([...items, newItem]);
    }
  };

  // Add combo item from modal
  const handleAddCombo = (comboItem: OrderItem) => {
    setItems([...items, comboItem]);
    // Auto switch delivery to free if standard combo
    if (deliveryType === 'standard' && items.length === 0) {
      setDeliveryType('free');
    }
  };

  const handleUpdateQuantity = (index: number, delta: number) => {
    const item = items[index];
    const newQty = item.quantity + delta;
    if (newQty <= 0) {
      handleRemoveItem(index);
      return;
    }
    const tax = calculateItemTax(item.unitPrice, newQty);
    const updated = [...items];
    updated[index] = {
      ...item,
      quantity: newQty,
      taxableAmount: tax.taxableAmount,
      cgstAmount: tax.cgstAmount,
      sgstAmount: tax.sgstAmount,
      totalAmount: tax.totalAmount,
    };
    setItems(updated);
  };

  const handleRemoveItem = (index: number) => {
    const updated = items.filter((_, i) => i !== index);
    setItems(updated);
  };

  const handleResetForm = () => {
    setCustomerName('');
    setCustomerPhone('');
    setCustomerAddress('');
    setCustomerCity('');
    setCustomerPincode('');
    setCustomerNotes('');
    setSelectedCustomerId(undefined);
    setItems([]);
    setDiscountValue(0);
    setDeliveryType('free');
    setPaymentMethod('upi');
    setPaymentStatus('paid');
  };

  // Build the complete invoice object
  const createInvoiceObject = (): Invoice | null => {
    if (items.length === 0) {
      alert('Please add at least one fragrance or combo to the invoice.');
      return null;
    }
    if (!customerPhone.trim()) {
      alert('Please enter the customer contact number for WhatsApp sharing and database records.');
      return null;
    }

    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().slice(0, 5);

    const invoiceNumber = db.incrementInvoiceNumber();

    const invoice: Invoice = {
      id: 'inv-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      invoiceNumber: invoiceNumber,
      customerId: selectedCustomerId,
      customerName: customerName.trim() || 'Valued Fragrance Customer',
      customerPhone: customerPhone.trim(),
      customerAddress: customerAddress.trim() || undefined,
      customerCity: customerCity.trim() || undefined,
      customerPincode: customerPincode.trim() || undefined,
      items: items,
      subtotalTaxable: totals.subtotalTaxable,
      cgstTotal: totals.cgstTotal,
      sgstTotal: totals.sgstTotal,
      gstTotal: totals.gstTotal,
      subtotalWithTax: totals.subtotalWithTax,
      discountType: discountType,
      discountValue: discountValue,
      discountAmount: totals.discountAmount,
      deliveryType: deliveryType,
      deliveryCharge: totals.deliveryCharge,
      grandTotal: totals.grandTotal,
      paymentMethod: paymentMethod,
      paymentStatus: paymentStatus,
      notes: customerNotes.trim() || undefined,
      date: dateStr,
      time: timeStr,
      createdAt: now.toISOString(),
    };

    return invoice;
  };

  // 1. Share via WhatsApp Action
  const handleShareWhatsApp = () => {
    const invoice = createInvoiceObject();
    if (!invoice) return;

    db.addInvoice(invoice);
    onInvoiceCreated(invoice);
    googleSheetsService.appendInvoiceToGoogleSheet(invoice).catch(console.warn);

    // Trigger WhatsApp
    openWhatsAppShare(invoice, settings);

    confetti({ particleCount: 50, spread: 60, origin: { y: 0.8 } });
    showToast(`Invoice #${invoice.invoiceNumber} shared on WhatsApp & saved to database!`);
  };

  // 2. Download PDF Action
  const handleDownloadPDF = () => {
    const invoice = createInvoiceObject();
    if (!invoice) return;

    db.addInvoice(invoice);
    onInvoiceCreated(invoice);
    googleSheetsService.appendInvoiceToGoogleSheet(invoice).catch(console.warn);

    generateInvoicePDF(invoice, settings);

    confetti({ particleCount: 40, spread: 50, origin: { y: 0.8 } });
    showToast(`Invoice #${invoice.invoiceNumber} PDF downloaded & saved!`);
  };

  // 3. Save & Reset Action
  const handleSaveInvoice = () => {
    const invoice = createInvoiceObject();
    if (!invoice) return;

    db.addInvoice(invoice);
    onInvoiceCreated(invoice);
    googleSheetsService.appendInvoiceToGoogleSheet(invoice).catch(console.warn);

    confetti({ particleCount: 60, spread: 70, origin: { y: 0.7 } });
    showToast(`Invoice #${invoice.invoiceNumber} saved successfully!`);
    handleResetForm();
  };

  // 4. Preview Action
  const handlePreview = () => {
    const invoice = createInvoiceObject();
    if (!invoice) return;
    onViewInvoicePreview(invoice);
  };

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 4000);
  };

  // Filter Catalog
  const filteredFragrances = fragrances.filter(f => {
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch = 
      f.name.toLowerCase().includes(query) ||
      f.number.toString().includes(query) ||
      (f.originalBrand && f.originalBrand.toLowerCase().includes(query)) ||
      f.category.toLowerCase().includes(query);

    if (selectedCategory === 'All') return matchesSearch;
    if (selectedCategory === 'Popular') return matchesSearch && f.isPopular;
    return matchesSearch && f.category === selectedCategory;
  });

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 space-y-4">
      {/* Toast Notification */}
      {successToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#5A5A40] text-white font-bold text-sm shadow-2xl border border-white/20 animate-bounce">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-300" />
          <span>{successToast}</span>
        </div>
      )}

      {/* Top Banner: Combo Set Button (Bento style) */}
      <div className="p-4 rounded-2xl bg-[#5A5A40] text-white border border-[#5A5A40] flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3 text-center sm:text-left">
          <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center text-white flex-shrink-0">
            <Gift className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 justify-center sm:justify-start">
              <h3 className="font-bold text-sm sm:text-base font-cinzel text-white">
                Special Combo Deals & Multi-Bottle Sets
              </h3>
              <span className="hidden md:inline px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-[#5A5A40]">
                10 OFFERS
              </span>
            </div>
            <p className="text-xs text-white/80">
              ₹749 for 30ml+30ml, ₹899 for 4×20ml Discovery, ₹1,449 for 50ml+100ml with <strong className="text-emerald-300">FREE Standard Delivery</strong>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsComboModalOpen(true)}
          className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-white hover:bg-stone-100 text-[#5A5A40] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition active:scale-95 flex-shrink-0 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-[#5A5A40]" />
          Browse & Add Combo
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column: Product Catalog & Fast Size Selector (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Catalog Header & Search */}
          <div className="p-4 rounded-2xl bg-white border border-[#e5e5e5] space-y-3 shadow-sm">
            <div className="flex flex-col sm:flex-row items-center gap-2 justify-between">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <span className="font-bold text-sm font-cinzel text-[#1a1a1a] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#5A5A40]" />
                  Fragrance Catalog (46 Available)
                </span>
              </div>
              {/* Search Bar */}
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search perfume or brand..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] placeholder-gray-400 focus:outline-none focus:border-[#5A5A40] focus:bg-white"
                />
              </div>
            </div>

            {/* Category Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
              {categories.map(cat => {
                const isActive = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                      isActive
                        ? 'bg-[#5A5A40] text-white shadow-sm'
                        : 'bg-[#f8f7f2] text-stone-600 hover:text-stone-900 border border-[#e5e5e5] hover:bg-stone-100'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Fragrance Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[620px] overflow-y-auto pr-1">
            {filteredFragrances.map(f => {
              return (
                <div
                  key={f.id}
                  className="p-3.5 rounded-2xl bg-white border border-[#e5e5e5] hover:border-[#5A5A40]/40 transition flex flex-col justify-between space-y-2.5 shadow-sm group"
                >
                  {/* Fragrance Info */}
                  <div>
                    <div className="flex items-start justify-between gap-1">
                      <h4 className="font-bold text-xs sm:text-sm text-[#1a1a1a] group-hover:text-[#5A5A40] transition line-clamp-1">
                        {f.number}. {f.name}
                      </h4>
                      {f.isPopular && (
                        <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-[#5A5A40]/10 text-[#5A5A40] border border-[#5A5A40]/20 flex-shrink-0">
                          HOT
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-gray-500 mt-0.5">
                      {f.originalBrand && (
                        <span className="text-[#5A5A40] font-medium">Insp: {f.originalBrand}</span>
                      )}
                      <span>• {f.category}</span>
                      <span>• {f.gender}</span>
                    </div>
                  </div>

                  {/* 4 Quick Size Add Buttons */}
                  <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-[#e5e5e5]">
                    {(['20ml', '30ml', '50ml', '100ml'] as const).map(size => {
                      const price = SIZE_PRICES[size].price;
                      const stock = f.stock[size];
                      const isLow = stock < 5;
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => handleAddSize(f, size)}
                          className="flex flex-col items-center justify-center p-1.5 rounded-xl bg-[#f8f7f2] hover:bg-[#5A5A40] hover:text-white border border-[#e5e5e5] hover:border-[#5A5A40] text-stone-700 transition active:scale-95 group/btn cursor-pointer"
                        >
                          <span className="text-[10px] font-bold uppercase">{size}</span>
                          <span className="text-[11px] font-bold text-[#5A5A40] group-hover/btn:text-white">
                            ₹{price}
                          </span>
                          <span className={`text-[8px] ${isLow ? 'text-rose-600 font-semibold' : 'text-gray-400 group-hover/btn:text-white/80'}`}>
                            {stock} left
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Customer Info, Cart & Invoice Actions (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Customer Details Box */}
          <div className="p-4 rounded-2xl bg-white border border-[#e5e5e5] space-y-3 shadow-sm relative">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs font-cinzel text-[#1a1a1a] flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#5A5A40]" />
                Customer Contact Details
              </span>
              <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                Auto-saved to Local DB
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Phone Input with Autocomplete */}
              <div className="relative">
                <label className="text-[10px] uppercase font-bold text-gray-500 block mb-1">
                  Contact No. (WhatsApp) *
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-gray-400" />
                  <input
                    type="tel"
                    placeholder="e.g. 9876543210"
                    value={customerPhone}
                    onChange={e => {
                      setCustomerPhone(e.target.value);
                      setShowCustomerSuggestions(true);
                    }}
                    onFocus={() => setShowCustomerSuggestions(true)}
                    className="w-full pl-8 pr-2 py-1.5 text-xs bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white font-mono"
                  />
                </div>

                {/* Suggestions Dropdown */}
                {showCustomerSuggestions && matchingCustomers.length > 0 && (
                  <div className="absolute top-full left-0 right-0 z-30 mt-1 bg-white border border-[#d1d1c4] rounded-xl shadow-xl overflow-hidden divide-y divide-gray-100">
                    {matchingCustomers.map(c => (
                      <div
                        key={c.id}
                        onClick={() => handleSelectCustomer(c)}
                        className="p-2 text-xs hover:bg-stone-50 cursor-pointer flex items-center justify-between text-[#1a1a1a]"
                      >
                        <div>
                          <p className="font-bold text-[#5A5A40]">{c.name}</p>
                          <p className="text-[10px] text-gray-500">{c.phone} {c.city ? `• ${c.city}` : ''}</p>
                        </div>
                        <span className="text-[10px] font-semibold text-gray-400">{c.totalOrders} orders</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Name Input */}
              <div>
                <label className="text-[10px] uppercase font-bold text-gray-500 block mb-1">
                  Customer Name
                </label>
                <input
                  type="text"
                  placeholder="Customer name"
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white"
                />
              </div>

              {/* Address / City */}
              <div className="sm:col-span-2 grid grid-cols-2 gap-2">
                <div>
                  <input
                    type="text"
                    placeholder="Address / Area (Optional)"
                    value={customerAddress}
                    onChange={e => setCustomerAddress(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white"
                  />
                </div>
                <div>
                  <input
                    type="text"
                    placeholder="City (e.g. Mumbai)"
                    value={customerCity}
                    onChange={e => setCustomerCity(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Cart & Calculation Box */}
          <div className="p-4 rounded-2xl bg-white border border-[#e5e5e5] space-y-3 shadow-sm">
            <div className="flex items-center justify-between pb-2 border-b border-[#e5e5e5]">
              <span className="font-bold text-xs font-cinzel text-[#1a1a1a] flex items-center gap-1.5">
                Current Invoice Items ({items.reduce((s, i) => s + i.quantity, 0)})
              </span>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() => setItems([])}
                  className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Clear Cart
                </button>
              )}
            </div>

            {/* Cart Items List */}
            {items.length === 0 ? (
              <div className="py-8 text-center text-gray-400 space-y-1.5">
                <Sparkles className="w-6 h-6 mx-auto text-[#5A5A40]/40" />
                <p className="text-xs font-medium text-stone-600">Cart is empty</p>
                <p className="text-[10px] text-gray-400">Click on any size button (+20ml, +30ml, etc.) or add a combo deal</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl bg-[#f8f7f2] border border-[#e5e5e5] flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-[#1a1a1a] truncate">{item.fragranceName}</span>
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-[#5A5A40]/10 text-[#5A5A40] border border-[#5A5A40]/20 uppercase flex-shrink-0">
                          {item.size}
                        </span>
                      </div>
                      {item.comboDetails && (
                        <p className="text-[10px] text-gray-500 truncate">
                          {item.comboDetails.bottles.map(b => b.fragranceName).join(', ')}
                        </p>
                      )}
                      <div className="text-[10px] text-gray-500 mt-0.5">
                        ₹{item.unitPrice} each • Taxable: ₹{item.taxableAmount} + 18% GST
                      </div>
                    </div>

                    {/* Qty & Price */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <div className="flex items-center border border-[#d1d1c4] rounded-lg bg-white overflow-hidden">
                        <button
                          type="button"
                          onClick={() => handleUpdateQuantity(idx, -1)}
                          className="px-2 py-1 text-gray-600 hover:text-black hover:bg-stone-100 cursor-pointer"
                        >
                          <Minus className="w-2.5 h-2.5" />
                        </button>
                        <span className="px-2 text-xs font-bold font-mono text-[#1a1a1a]">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => handleUpdateQuantity(idx, 1)}
                          className="px-2 py-1 text-gray-600 hover:text-black hover:bg-stone-100 cursor-pointer"
                        >
                          <Plus className="w-2.5 h-2.5" />
                        </button>
                      </div>

                      <span className="font-bold text-[#5A5A40] text-xs font-cinzel w-14 text-right">
                        {formatCurrency(item.totalAmount)}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="text-gray-400 hover:text-rose-600 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Discount & Delivery Options */}
            <div className="pt-2 border-t border-[#e5e5e5] space-y-2 text-xs">
              {/* Delivery Selector */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-gray-600 flex items-center gap-1 text-[11px] font-medium">
                  <Truck className="w-3.5 h-3.5 text-[#5A5A40]" /> Delivery Mode:
                </span>
                <select
                  value={deliveryType}
                  onChange={e => setDeliveryType(e.target.value as DeliveryType)}
                  className="bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl px-2.5 py-1 text-xs text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40]"
                >
                  <option value="free">FREE Delivery (₹0)</option>
                  <option value="standard">Standard Delivery (₹150)</option>
                  <option value="express">Express / Same-Day (₹298)</option>
                  <option value="pickup">Store Pickup (₹0)</option>
                  <option value="custom">Custom Delivery Charge</option>
                </select>
              </div>

              {deliveryType === 'custom' && (
                <div className="flex items-center justify-end gap-2">
                  <span className="text-gray-500 text-[11px]">Custom Fee:</span>
                  <input
                    type="number"
                    value={customDeliveryFee || ''}
                    onChange={e => setCustomDeliveryFee(Number(e.target.value))}
                    placeholder="₹ Amount"
                    className="w-24 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl px-2 py-1 text-xs text-[#1a1a1a]"
                  />
                </div>
              )}

              {/* Discount Input */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-gray-600 flex items-center gap-1 text-[11px] font-medium">
                  <Percent className="w-3.5 h-3.5 text-[#5A5A40]" /> Discount (Optional):
                </span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    value={discountValue || ''}
                    onChange={e => setDiscountValue(Number(e.target.value))}
                    placeholder="0"
                    className="w-16 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl px-2 py-1 text-xs text-[#1a1a1a] text-right"
                  />
                  <button
                    type="button"
                    onClick={() => setDiscountType(discountType === 'flat' ? 'percentage' : 'flat')}
                    className="px-2 py-1 rounded-lg bg-[#5A5A40] text-[10px] font-bold text-white cursor-pointer"
                  >
                    {discountType === 'flat' ? '₹ Flat' : '% Off'}
                  </button>
                </div>
              </div>

              {/* Payment Mode & Status */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="text-[10px] uppercase font-bold text-gray-500 block mb-0.5">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={e => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl px-2 py-1 text-xs text-[#1a1a1a]"
                  >
                    <option value="upi">UPI (GPay / PhonePe)</option>
                    <option value="cash">Cash on Hand</option>
                    <option value="card">Card Payment</option>
                    <option value="bank_transfer">Bank NEFT/IMPS</option>
                    <option value="credit">Store Credit / Pay Later</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-gray-500 block mb-0.5">Payment Status</label>
                  <select
                    value={paymentStatus}
                    onChange={e => setPaymentStatus(e.target.value as PaymentStatus)}
                    className="w-full bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl px-2 py-1 text-xs text-[#1a1a1a]"
                  >
                    <option value="paid">✅ Paid in Full</option>
                    <option value="pending">⏳ Payment Pending</option>
                    <option value="partially_paid">⚠️ Partially Paid</option>
                  </select>
                </div>
              </div>
            </div>

            {/* GST Tax Breakdown Calculation Ledger */}
            <div className="p-3.5 rounded-2xl bg-[#f8f7f2] border border-[#d1d1c4] space-y-1.5 text-xs">
              <div className="flex justify-between text-gray-600">
                <span>Taxable Amount (Excl. 18% GST):</span>
                <span className="font-semibold">{formatCurrency(totals.subtotalTaxable)}</span>
              </div>
              <div className="flex justify-between text-gray-500 text-[11px]">
                <span>CGST (9%):</span>
                <span>{formatCurrency(totals.cgstTotal)}</span>
              </div>
              <div className="flex justify-between text-gray-500 text-[11px]">
                <span>SGST (9%):</span>
                <span>{formatCurrency(totals.sgstTotal)}</span>
              </div>
              <div className="flex justify-between text-[#5A5A40] font-semibold">
                <span>Total 18% GST Included:</span>
                <span>{formatCurrency(totals.gstTotal)}</span>
              </div>
              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-rose-600 font-semibold">
                  <span>Discount:</span>
                  <span>-{formatCurrency(totals.discountAmount)}</span>
                </div>
              )}
              {totals.deliveryCharge > 0 && (
                <div className="flex justify-between text-stone-700 font-semibold">
                  <span>Delivery Charge:</span>
                  <span>+{formatCurrency(totals.deliveryCharge)}</span>
                </div>
              )}

              {/* Grand Total Bar */}
              <div className="pt-2 border-t border-[#d1d1c4] flex items-center justify-between">
                <span className="font-bold text-sm text-[#1a1a1a] font-cinzel">GRAND TOTAL:</span>
                <span className="font-bold text-xl sm:text-2xl text-[#5A5A40] font-cinzel">
                  {formatCurrency(totals.grandTotal)}
                </span>
              </div>
            </div>

            {/* Core Action Buttons */}
            <div className="space-y-2 pt-2">
              {/* Primary WhatsApp Share Button */}
              <button
                type="button"
                onClick={handleShareWhatsApp}
                disabled={items.length === 0}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                Share Invoice on WhatsApp
              </button>

              {/* Secondary Buttons Row */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPDF}
                  disabled={items.length === 0}
                  className="py-2.5 rounded-xl bg-[#5A5A40] hover:bg-[#4a4a34] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-50 shadow-sm cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  PDF Invoice
                </button>

                <button
                  type="button"
                  onClick={handlePreview}
                  disabled={items.length === 0}
                  className="py-2.5 rounded-xl bg-white hover:bg-stone-50 text-stone-800 border border-[#d1d1c4] font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-[#5A5A40]" />
                  Preview
                </button>

                <button
                  type="button"
                  onClick={handleSaveInvoice}
                  disabled={items.length === 0}
                  className="py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-50 shadow-sm cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save & Next
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Combo Modal */}
      {isComboModalOpen && (
        <ComboSelectorModal
          fragrances={fragrances}
          onClose={() => setIsComboModalOpen(false)}
          onAddCombo={handleAddCombo}
        />
      )}
    </div>
  );
};
