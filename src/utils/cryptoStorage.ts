import { Customer, Fragrance, Invoice, StoreSettings } from '../types';
import { INITIAL_FRAGRANCES, DEFAULT_STORE_SETTINGS } from '../data/catalog';

const STORAGE_KEYS = {
  INVOICES: 'ajf_db_invoices_v1',
  CUSTOMERS: 'ajf_db_customers_v1',
  FRAGRANCES: 'ajf_db_fragrances_v1',
  SETTINGS: 'ajf_db_settings_v1',
  SECRET_SALT: 'ajf_perfumes_sec_2026',
};

// Obfuscation / Encryption helper for sensitive client data in localStorage
function encryptData(data: unknown): string {
  try {
    const json = JSON.stringify(data);
    // Base64 encoding with XOR obfuscation key
    const key = STORAGE_KEYS.SECRET_SALT;
    let xorStr = '';
    for (let i = 0; i < json.length; i++) {
      xorStr += String.fromCharCode(json.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    return btoa(encodeURIComponent(xorStr));
  } catch (e) {
    console.error('Encryption error', e);
    return JSON.stringify(data);
  }
}

function decryptData<T>(cipher: string, fallback: T): T {
  if (!cipher) return fallback;
  try {
    const xorStr = decodeURIComponent(atob(cipher));
    const key = STORAGE_KEYS.SECRET_SALT;
    let json = '';
    for (let i = 0; i < xorStr.length; i++) {
      json += String.fromCharCode(xorStr.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    return JSON.parse(json) as T;
  } catch (e) {
    // If plaintext or corrupted fallback
    try {
      return JSON.parse(cipher) as T;
    } catch {
      return fallback;
    }
  }
}

export const db = {
  // Invoices
  getInvoices(): Invoice[] {
    const raw = localStorage.getItem(STORAGE_KEYS.INVOICES);
    return decryptData<Invoice[]>(raw || '', []);
  },

  saveInvoices(invoices: Invoice[]): void {
    localStorage.setItem(STORAGE_KEYS.INVOICES, encryptData(invoices));
  },

  addInvoice(invoice: Invoice): Invoice[] {
    const invoices = this.getInvoices();
    const updated = [invoice, ...invoices.filter(i => i.id !== invoice.id)];
    this.saveInvoices(updated);

    // Auto-update or add customer record
    this.upsertCustomerFromInvoice(invoice);

    // Deduct stock for items
    this.deductStockForInvoice(invoice);

    return updated;
  },

  deleteInvoice(id: string): Invoice[] {
    const invoices = this.getInvoices().filter(i => i.id !== id);
    this.saveInvoices(invoices);
    return invoices;
  },

  // Customers
  getCustomers(): Customer[] {
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOMERS);
    return decryptData<Customer[]>(raw || '', []);
  },

  saveCustomers(customers: Customer[]): void {
    localStorage.setItem(STORAGE_KEYS.CUSTOMERS, encryptData(customers));
  },

  upsertCustomerFromInvoice(invoice: Invoice): Customer {
    const customers = this.getCustomers();
    const cleanPhone = invoice.customerPhone.replace(/\D/g, '');
    const existingIndex = customers.findIndex(c => c.phone.replace(/\D/g, '') === cleanPhone);

    const now = new Date().toISOString();

    if (existingIndex >= 0) {
      const existing = customers[existingIndex];
      const updatedCustomer: Customer = {
        ...existing,
        name: invoice.customerName || existing.name,
        address: invoice.customerAddress || existing.address,
        city: invoice.customerCity || existing.city,
        pincode: invoice.customerPincode || existing.pincode,
        totalSpent: (existing.totalSpent || 0) + invoice.grandTotal,
        totalOrders: (existing.totalOrders || 0) + 1,
        lastOrderDate: invoice.date || now.split('T')[0],
      };
      customers[existingIndex] = updatedCustomer;
      this.saveCustomers(customers);
      return updatedCustomer;
    } else {
      const newCustomer: Customer = {
        id: 'cust-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
        name: invoice.customerName,
        phone: invoice.customerPhone,
        address: invoice.customerAddress,
        city: invoice.customerCity,
        pincode: invoice.customerPincode,
        totalSpent: invoice.grandTotal,
        totalOrders: 1,
        lastOrderDate: invoice.date || now.split('T')[0],
        createdAt: now,
      };
      customers.unshift(newCustomer);
      this.saveCustomers(customers);
      return newCustomer;
    }
  },

  updateCustomer(customer: Customer): Customer[] {
    const customers = this.getCustomers();
    const index = customers.findIndex(c => c.id === customer.id);
    if (index >= 0) {
      customers[index] = customer;
    } else {
      customers.unshift(customer);
    }
    this.saveCustomers(customers);
    return customers;
  },

  deleteCustomer(id: string): Customer[] {
    const customers = this.getCustomers().filter(c => c.id !== id);
    this.saveCustomers(customers);
    return customers;
  },

  // Fragrances & Inventory
  getFragrances(): Fragrance[] {
    const raw = localStorage.getItem(STORAGE_KEYS.FRAGRANCES);
    const list = decryptData<Fragrance[]>(raw || '', []);
    if (!list || list.length === 0) {
      this.saveFragrances(INITIAL_FRAGRANCES);
      return INITIAL_FRAGRANCES;
    }
    return list;
  },

  saveFragrances(fragrances: Fragrance[]): void {
    localStorage.setItem(STORAGE_KEYS.FRAGRANCES, encryptData(fragrances));
  },

  addFragrance(fragrance: Fragrance): Fragrance[] {
    const fragrances = this.getFragrances();
    const updated = [fragrance, ...fragrances.filter(f => f.id !== fragrance.id)];
    this.saveFragrances(updated);
    return updated;
  },

  updateFragrance(fragrance: Fragrance): Fragrance[] {
    const fragrances = this.getFragrances();
    const index = fragrances.findIndex(f => f.id === fragrance.id);
    if (index >= 0) {
      fragrances[index] = fragrance;
    } else {
      fragrances.unshift(fragrance);
    }
    this.saveFragrances(fragrances);
    return fragrances;
  },

  deleteFragrance(id: string): Fragrance[] {
    const fragrances = this.getFragrances().filter(f => f.id !== id);
    this.saveFragrances(fragrances);
    return fragrances;
  },

  updateFragranceStock(id: string, size: '20ml' | '30ml' | '50ml' | '100ml', newQty: number): Fragrance[] {
    const fragrances = this.getFragrances();
    const index = fragrances.findIndex(f => f.id === id);
    if (index >= 0) {
      fragrances[index].stock[size] = Math.max(0, newQty);
      this.saveFragrances(fragrances);
    }
    return fragrances;
  },

  deductStockForInvoice(invoice: Invoice): void {
    const fragrances = this.getFragrances();
    let modified = false;

    for (const item of invoice.items) {
      if (item.comboDetails) {
        // Deduct each bottle in combo
        for (const bottle of item.comboDetails.bottles) {
          const match = fragrances.find(f => f.name.toLowerCase() === bottle.fragranceName.toLowerCase());
          const sizeKey = bottle.size.toLowerCase().replace(/\s/g, '') as '20ml' | '30ml' | '50ml' | '100ml';
          if (match && match.stock[sizeKey] !== undefined) {
            match.stock[sizeKey] = Math.max(0, match.stock[sizeKey] - item.quantity);
            modified = true;
          }
        }
      } else {
        const match = fragrances.find(f => f.id === item.fragranceId || f.name.toLowerCase() === item.fragranceName.toLowerCase());
        const sizeKey = item.size as '20ml' | '30ml' | '50ml' | '100ml';
        if (match && match.stock[sizeKey] !== undefined) {
          match.stock[sizeKey] = Math.max(0, match.stock[sizeKey] - item.quantity);
          modified = true;
        }
      }
    }

    if (modified) {
      this.saveFragrances(fragrances);
    }
  },

  // Settings
  getSettings(): StoreSettings {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    const settings = decryptData<StoreSettings>(raw || '', DEFAULT_STORE_SETTINGS);
    const merged = { ...DEFAULT_STORE_SETTINGS, ...settings };

    // If stored settings had placeholder mock values, update to registered Al Jabbar credentials
    if (!settings || settings.gstin === '27AAACA0000A1Z5' || settings.phone === '+91 98765 43210' || !settings.gstin) {
      merged.storeName = DEFAULT_STORE_SETTINGS.storeName;
      merged.gstin = DEFAULT_STORE_SETTINGS.gstin;
      merged.addressLine1 = DEFAULT_STORE_SETTINGS.addressLine1;
      merged.addressLine2 = DEFAULT_STORE_SETTINGS.addressLine2;
      merged.city = DEFAULT_STORE_SETTINGS.city;
      merged.state = DEFAULT_STORE_SETTINGS.state;
      merged.pincode = DEFAULT_STORE_SETTINGS.pincode;
      merged.phone = DEFAULT_STORE_SETTINGS.phone;
      merged.whatsappNumber = DEFAULT_STORE_SETTINGS.whatsappNumber;
      merged.email = DEFAULT_STORE_SETTINGS.email;
      merged.upiId = DEFAULT_STORE_SETTINGS.upiId;
      merged.upiName = DEFAULT_STORE_SETTINGS.upiName;
      this.saveSettings(merged);
    }

    return merged;
  },

  saveSettings(settings: StoreSettings): void {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, encryptData(settings));
  },

  incrementInvoiceNumber(): string {
    const settings = this.getSettings();
    const nextNum = settings.nextInvoiceNumber || 1001;
    const invNum = `${settings.invoicePrefix || 'AJF-2026-'}${nextNum}`;
    settings.nextInvoiceNumber = nextNum + 1;
    this.saveSettings(settings);
    return invNum;
  },

  // Full Database Backup & Restore
  exportBackupJSON(): string {
    const backup = {
      version: '1.0',
      timestamp: new Date().toISOString(),
      store: 'Al Jabbar Fragrances',
      invoices: this.getInvoices(),
      customers: this.getCustomers(),
      fragrances: this.getFragrances(),
      settings: this.getSettings(),
    };
    return JSON.stringify(backup, null, 2);
  },

  importBackupJSON(jsonString: string): { success: boolean; message: string } {
    try {
      const data = JSON.parse(jsonString);
      if (Array.isArray(data.invoices)) this.saveInvoices(data.invoices);
      if (Array.isArray(data.customers)) this.saveCustomers(data.customers);
      if (Array.isArray(data.fragrances)) this.saveFragrances(data.fragrances);
      if (data.settings && typeof data.settings === 'object') this.saveSettings(data.settings);
      return { success: true, message: 'Database restored successfully!' };
    } catch (err: any) {
      return { success: false, message: 'Invalid backup format: ' + err.message };
    }
  },

  resetToDefault(): void {
    localStorage.removeItem(STORAGE_KEYS.INVOICES);
    localStorage.removeItem(STORAGE_KEYS.CUSTOMERS);
    localStorage.removeItem(STORAGE_KEYS.FRAGRANCES);
    localStorage.removeItem(STORAGE_KEYS.SETTINGS);
  }
};
