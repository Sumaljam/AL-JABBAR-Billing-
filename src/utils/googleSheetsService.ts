/**
 * Google Sheets & Drive Integration Service
 * Uses Google Identity Services (GSI) Token Client & REST API to store:
 * 1. Invoices Sheet (Invoice #, Date, Customer Name, Phone, Address, Items Summary, Subtotal, CGST, SGST, Total GST, Grand Total, Payment Method, Status)
 * 2. Fragrance Inventory Sheet (Number, Name, Brand Inspiration, Category, Gender, 20ml, 30ml, 50ml, 100ml, Total Stock)
 * 3. Customers Sheet (Name, Phone, Address, City, Total Orders, Total Spent, Last Order Date)
 */

import { Invoice, Fragrance, Customer, StoreSettings } from '../types';

declare global {
  interface Window {
    google?: any;
    gapi?: any;
  }
}

const SCOPES = 'https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive.file';
const STORAGE_SHEET_ID_KEY = 'ajf_google_sheet_id';
const STORAGE_SHEET_URL_KEY = 'ajf_google_sheet_url';
const STORAGE_SHEET_LAST_SYNC = 'ajf_google_sheet_last_sync';

let tokenClient: any = null;
let currentAccessToken: string | null = null;
let tokenExpiresAt: number = 0;

export interface SheetSyncState {
  spreadsheetId: string | null;
  spreadsheetUrl: string | null;
  lastSyncedAt: string | null;
  isConnected: boolean;
  isSyncing: boolean;
  error: string | null;
}

/**
 * Load Google Identity Services script dynamically if not present
 */
export async function loadGsiScript(): Promise<void> {
  if (window.google?.accounts?.oauth2) {
    return;
  }

  return new Promise((resolve, reject) => {
    const existingScript = document.getElementById('gsi-client-script');
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve());
      return;
    }

    const script = document.createElement('script');
    script.id = 'gsi-client-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = (err) => reject(new Error('Failed to load Google Identity Services SDK'));
    document.head.appendChild(script);
  });
}

/**
 * Request OAuth Token from user
 */
export async function requestGoogleToken(clientId?: string): Promise<string> {
  await loadGsiScript();

  // If token is still fresh, reuse it
  if (currentAccessToken && Date.now() < tokenExpiresAt - 60000) {
    return currentAccessToken;
  }

  return new Promise((resolve, reject) => {
    try {
      // Use client ID or let GSI use the project token client
      tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId || '4888495644-fake.apps.googleusercontent.com', // Will be auto-handled or user provided
        scope: SCOPES,
        callback: (tokenResponse: any) => {
          if (tokenResponse && tokenResponse.access_token) {
            currentAccessToken = tokenResponse.access_token;
            tokenExpiresAt = Date.now() + (tokenResponse.expires_in || 3599) * 1000;
            resolve(tokenResponse.access_token);
          } else if (tokenResponse && tokenResponse.error) {
            reject(new Error(tokenResponse.error_description || tokenResponse.error));
          } else {
            reject(new Error('Failed to acquire Google OAuth token'));
          }
        },
      });

      tokenClient.requestAccessToken({ prompt: '' });
    } catch (err: any) {
      reject(err);
    }
  });
}

export const googleSheetsService = {
  getSpreadsheetId(): string | null {
    return localStorage.getItem(STORAGE_SHEET_ID_KEY);
  },

  getSpreadsheetUrl(): string | null {
    return localStorage.getItem(STORAGE_SHEET_URL_KEY);
  },

  getLastSync(): string | null {
    return localStorage.getItem(STORAGE_SHEET_LAST_SYNC);
  },

  setSpreadsheet(id: string, url: string) {
    localStorage.setItem(STORAGE_SHEET_ID_KEY, id);
    localStorage.setItem(STORAGE_SHEET_URL_KEY, url);
  },

  setLastSync(timeStr: string) {
    localStorage.setItem(STORAGE_SHEET_LAST_SYNC, timeStr);
  },

  disconnect() {
    localStorage.removeItem(STORAGE_SHEET_ID_KEY);
    localStorage.removeItem(STORAGE_SHEET_URL_KEY);
    localStorage.removeItem(STORAGE_SHEET_LAST_SYNC);
    currentAccessToken = null;
  },

  /**
   * Helper to perform Google REST API requests
   */
  async fetchApi(url: string, options: RequestInit = {}): Promise<any> {
    const token = await requestGoogleToken();
    const headers = {
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };

    const response = await fetch(url, { ...options, headers });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Google API Error (${response.status}): ${errText}`);
    }
    return response.json();
  },

  /**
   * Create Master Billing Spreadsheet in Google Sheets
   */
  async createMasterSpreadsheet(storeName: string = 'Al Jabbar Fragrances'): Promise<{ id: string; url: string }> {
    const title = `${storeName} - Live Billing & Database (Master)`;
    const body = {
      properties: {
        title,
      },
      sheets: [
        {
          properties: {
            title: 'Sales Invoices',
            gridProperties: { rowCount: 1000, columnCount: 16, frozenRowCount: 1 },
          },
        },
        {
          properties: {
            title: 'Perfume Inventory',
            gridProperties: { rowCount: 500, columnCount: 12, frozenRowCount: 1 },
          },
        },
        {
          properties: {
            title: 'Customers Directory',
            gridProperties: { rowCount: 500, columnCount: 9, frozenRowCount: 1 },
          },
        },
      ],
    };

    const res = await this.fetchApi('https://sheets.googleapis.com/v4/spreadsheets', {
      method: 'POST',
      body: JSON.stringify(body),
    });

    const spreadsheetId = res.spreadsheetId;
    const spreadsheetUrl = res.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;

    this.setSpreadsheet(spreadsheetId, spreadsheetUrl);

    // Initialize Headers with Styles
    await this.initializeSheetHeaders(spreadsheetId);

    return { id: spreadsheetId, url: spreadsheetUrl };
  },

  /**
   * Initialize styled table column headers
   */
  async initializeSheetHeaders(spreadsheetId: string): Promise<void> {
    const invoiceHeaders = [
      'Invoice #',
      'Date',
      'Time',
      'Customer Name',
      'Customer Phone',
      'Delivery Address',
      'Items Purchased Summary',
      'Taxable Subtotal (INR)',
      'CGST (9%)',
      'SGST (9%)',
      'Total GST (18%)',
      'Discount (INR)',
      'Delivery (INR)',
      'Grand Total (INR)',
      'Payment Method',
      'Payment Status',
    ];

    const inventoryHeaders = [
      'Item #',
      'Fragrance Name',
      'Inspiration / Brand',
      'Category',
      'Gender',
      '20 ML Stock',
      '30 ML Stock',
      '50 ML Stock',
      '100 ML Stock',
      'Total Units',
      'Notes Description',
      'Best Seller Badge',
    ];

    const customerHeaders = [
      'Customer Name',
      'Phone Number',
      'Delivery Address',
      'City',
      'Total Orders',
      'Total Spent (INR)',
      'Last Order Date',
      'First Order Date',
      'VIP Status',
    ];

    const data = [
      {
        range: "'Sales Invoices'!A1:P1",
        values: [invoiceHeaders],
      },
      {
        range: "'Perfume Inventory'!A1:L1",
        values: [inventoryHeaders],
      },
      {
        range: "'Customers Directory'!A1:I1",
        values: [customerHeaders],
      },
    ];

    await this.fetchApi(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`, {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data,
      }),
    });
  },

  /**
   * Push all Invoices, Catalogue Inventory, and Customers to Google Sheets in real-time
   */
  async syncAllDataToGoogleSheets(
    invoices: Invoice[],
    fragrances: Fragrance[],
    customers: Customer[],
    settings: StoreSettings
  ): Promise<{ success: boolean; spreadsheetUrl: string }> {
    let spreadsheetId = this.getSpreadsheetId();
    let spreadsheetUrl = this.getSpreadsheetUrl();

    if (!spreadsheetId) {
      const created = await this.createMasterSpreadsheet(settings.storeName);
      spreadsheetId = created.id;
      spreadsheetUrl = created.url;
    }

    // Format Invoices Rows
    const invoiceRows = invoices.map((inv) => {
      const itemsSummary = inv.items
        .map((item) => {
          if (item.comboDetails) {
            const inner = item.comboDetails.bottles.map((b) => `${b.slotLabel}: ${b.fragranceName}`).join(' + ');
            return `[Combo: ${item.fragranceName} (Qty: ${item.quantity}) -> ${inner}]`;
          }
          return `${item.fragranceName} (${item.size}) x${item.quantity}`;
        })
        .join('; ');

      return [
        inv.invoiceNumber,
        inv.date,
        inv.time || '',
        inv.customerName || 'Walk-in Customer',
        inv.customerPhone || '',
        `${inv.customerAddress || ''} ${inv.customerCity || ''}`.trim(),
        itemsSummary,
        inv.subtotalTaxable,
        inv.cgstTotal,
        inv.sgstTotal,
        inv.gstTotal,
        inv.discountAmount || 0,
        inv.deliveryCharge || 0,
        inv.grandTotal,
        inv.paymentMethod.toUpperCase(),
        inv.paymentStatus.toUpperCase(),
      ];
    });

    // Format Inventory Rows
    const inventoryRows = fragrances.map((f) => {
      const totalUnits = f.stock['20ml'] + f.stock['30ml'] + f.stock['50ml'] + f.stock['100ml'];
      return [
        f.number,
        f.name,
        f.originalBrand || '',
        f.category,
        f.gender,
        f.stock['20ml'] || 0,
        f.stock['30ml'] || 0,
        f.stock['50ml'] || 0,
        f.stock['100ml'] || 0,
        totalUnits,
        f.description || '',
        f.isPopular ? 'YES' : 'NO',
      ];
    });

    // Format Customer Rows
    const customerRows = customers.map((c) => [
      c.name,
      c.phone,
      c.address || '',
      c.city || '',
      c.totalOrders,
      c.totalSpent,
      c.lastOrderDate,
      c.createdAt || c.lastOrderDate,
      c.totalOrders >= 3 ? 'VIP Client' : 'Regular',
    ]);

    // Clear old records first (from Row 2 down) to avoid stale row leftovers
    try {
      await this.fetchApi(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/'Sales Invoices'!A2:P1000:clear`, {
        method: 'POST',
      });
      await this.fetchApi(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/'Perfume Inventory'!A2:L1000:clear`, {
        method: 'POST',
      });
      await this.fetchApi(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/'Customers Directory'!A2:I1000:clear`, {
        method: 'POST',
      });
    } catch (e) {
      console.warn('Clear range skipped or error:', e);
    }

    // Batch Update with Data
    const dataToUpdate = [
      {
        range: `'Sales Invoices'!A2:P${Math.max(2, invoiceRows.length + 1)}`,
        values: invoiceRows.length > 0 ? invoiceRows : [['- No invoices logged yet -']],
      },
      {
        range: `'Perfume Inventory'!A2:L${Math.max(2, inventoryRows.length + 1)}`,
        values: inventoryRows.length > 0 ? inventoryRows : [['- No fragrances logged yet -']],
      },
      {
        range: `'Customers Directory'!A2:I${Math.max(2, customerRows.length + 1)}`,
        values: customerRows.length > 0 ? customerRows : [['- No customers logged yet -']],
      },
    ];

    await this.fetchApi(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`, {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: dataToUpdate,
      }),
    });

    const syncTime = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
    this.setLastSync(syncTime);

    return {
      success: true,
      spreadsheetUrl: spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
    };
  },

  /**
   * Append a single new invoice immediately after POS checkout
   */
  async appendInvoiceToGoogleSheet(invoice: Invoice): Promise<void> {
    const spreadsheetId = this.getSpreadsheetId();
    if (!spreadsheetId) return;

    try {
      const itemsSummary = invoice.items
        .map((item) => {
          if (item.comboDetails) {
            const inner = item.comboDetails.bottles.map((b) => `${b.slotLabel}: ${b.fragranceName}`).join(' + ');
            return `[Combo: ${item.fragranceName} (Qty: ${item.quantity}) -> ${inner}]`;
          }
          return `${item.fragranceName} (${item.size}) x${item.quantity}`;
        })
        .join('; ');

      const row = [
        invoice.invoiceNumber,
        invoice.date,
        invoice.time || '',
        invoice.customerName || 'Walk-in Customer',
        invoice.customerPhone || '',
        `${invoice.customerAddress || ''} ${invoice.customerCity || ''}`.trim(),
        itemsSummary,
        invoice.subtotalTaxable,
        invoice.cgstTotal,
        invoice.sgstTotal,
        invoice.gstTotal,
        invoice.discountAmount || 0,
        invoice.deliveryCharge || 0,
        invoice.grandTotal,
        invoice.paymentMethod.toUpperCase(),
        invoice.paymentStatus.toUpperCase(),
      ];

      await this.fetchApi(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/'Sales Invoices'!A:P:append?valueInputOption=USER_ENTERED`, {
        method: 'POST',
        body: JSON.stringify({
          values: [row],
        }),
      });

      this.setLastSync(new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }));
    } catch (e) {
      console.warn('Background append invoice to Google Sheet failed:', e);
    }
  },
};
