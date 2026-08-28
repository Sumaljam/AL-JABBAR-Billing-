import React, { useState, useEffect } from 'react';
import { ActiveTab, Customer, Fragrance, Invoice, StoreSettings } from './types';
import { db } from './utils/cryptoStorage';
import { Header } from './components/Header';
import { POSInvoiceBuilder } from './components/POSInvoiceBuilder';
import { InvoiceHistory } from './components/InvoiceHistory';
import { CustomerDirectory } from './components/CustomerDirectory';
import { InventoryManager } from './components/InventoryManager';
import { DashboardAnalytics } from './components/DashboardAnalytics';
import { StoreSettingsModal } from './components/StoreSettingsModal';
import { InvoicePreviewModal } from './components/InvoicePreviewModal';
import { INITIAL_FRAGRANCES } from './data/catalog';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('pos');
  const [fragrances, setFragrances] = useState<Fragrance[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(db.getSettings());
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);

  // Load all data from encrypted local storage on mount
  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = () => {
    const loadedFragrances = db.getFragrances();
    const loadedCustomers = db.getCustomers();
    const loadedInvoices = db.getInvoices();
    const loadedSettings = db.getSettings();

    // If fresh install with 0 invoices, seed sample data for realistic experience
    if (loadedInvoices.length === 0 && loadedCustomers.length === 0) {
      seedInitialData(loadedFragrances, loadedSettings);
    } else {
      setFragrances(loadedFragrances);
      setCustomers(loadedCustomers);
      setInvoices(loadedInvoices);
      setSettings(loadedSettings);
    }
  };

  const seedInitialData = (baseFragrances: Fragrance[], baseSettings: StoreSettings) => {
    const today = new Date().toISOString().split('T')[0];
    const timeNow = new Date().toTimeString().slice(0, 5);

    const sampleInvoices: Invoice[] = [
      {
        id: 'inv-sample-1',
        invoiceNumber: 'AJF-2026-1001',
        customerName: 'Mohammed Tariq',
        customerPhone: '9820123456',
        customerAddress: 'Bandra West, Hill Road',
        customerCity: 'Mumbai',
        items: [
          {
            id: 'item-s1',
            fragranceId: 'f-12',
            fragranceName: '12. Aventus Creed',
            size: '50ml',
            unitPrice: 599,
            quantity: 1,
            taxableAmount: 507.63,
            cgstAmount: 45.69,
            sgstAmount: 45.68,
            totalAmount: 599,
          },
          {
            id: 'item-s2',
            fragranceId: 'f-24',
            fragranceName: '24. White Oud',
            size: '30ml',
            unitPrice: 399,
            quantity: 1,
            taxableAmount: 338.14,
            cgstAmount: 30.43,
            sgstAmount: 30.43,
            totalAmount: 399,
          }
        ],
        subtotalTaxable: 845.77,
        cgstTotal: 76.12,
        sgstTotal: 76.11,
        gstTotal: 152.23,
        subtotalWithTax: 998,
        discountType: 'flat',
        discountValue: 0,
        discountAmount: 0,
        deliveryType: 'free',
        deliveryCharge: 0,
        grandTotal: 998,
        paymentMethod: 'upi',
        paymentStatus: 'paid',
        date: today,
        time: timeNow,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'inv-sample-2',
        invoiceNumber: 'AJF-2026-1002',
        customerName: 'Ayesha Merchant',
        customerPhone: '9819876543',
        customerAddress: 'Lokhandwala Complex, Andheri West',
        customerCity: 'Mumbai',
        items: [
          {
            id: 'item-s3',
            fragranceId: 'combo-combo-30-30',
            fragranceName: '30 ML + 30 ML Duo',
            size: 'combo',
            unitPrice: 749,
            quantity: 1,
            taxableAmount: 634.75,
            cgstAmount: 57.13,
            sgstAmount: 57.12,
            totalAmount: 749,
            comboDetails: {
              comboId: 'combo-30-30',
              comboTitle: '30 ML + 30 ML Duo',
              bottles: [
                { slotLabel: 'Fragrance 1 (30 ML)', size: '30ml', fragranceName: "Victoria's Secret Cherry" },
                { slotLabel: 'Fragrance 2 (30 ML)', size: '30ml', fragranceName: 'Chanel Chance' },
              ]
            }
          }
        ],
        subtotalTaxable: 634.75,
        cgstTotal: 57.13,
        sgstTotal: 57.12,
        gstTotal: 114.25,
        subtotalWithTax: 749,
        discountType: 'flat',
        discountValue: 0,
        discountAmount: 0,
        deliveryType: 'free',
        deliveryCharge: 0,
        grandTotal: 749,
        paymentMethod: 'upi',
        paymentStatus: 'paid',
        date: today,
        time: timeNow,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'inv-sample-3',
        invoiceNumber: 'AJF-2026-1003',
        customerName: 'Zaid Khan',
        customerPhone: '9867543210',
        customerAddress: 'Colaba Causeway',
        customerCity: 'Mumbai',
        items: [
          {
            id: 'item-s4',
            fragranceId: 'combo-combo-4x20',
            fragranceName: '4 × 20 ML Discovery Set',
            size: 'combo',
            unitPrice: 899,
            quantity: 1,
            taxableAmount: 761.86,
            cgstAmount: 68.57,
            sgstAmount: 68.57,
            totalAmount: 899,
            comboDetails: {
              comboId: 'combo-4x20',
              comboTitle: '4 × 20 ML Discovery Set',
              bottles: [
                { slotLabel: 'Fragrance 1', size: '20ml', fragranceName: 'LV Imagination' },
                { slotLabel: 'Fragrance 2', size: '20ml', fragranceName: 'Bleu de Chanel' },
                { slotLabel: 'Fragrance 3', size: '20ml', fragranceName: 'Dior Sauvage' },
                { slotLabel: 'Fragrance 4', size: '20ml', fragranceName: 'Rasasi Hawas' },
              ]
            }
          }
        ],
        subtotalTaxable: 761.86,
        cgstTotal: 68.57,
        sgstTotal: 68.57,
        gstTotal: 137.14,
        subtotalWithTax: 899,
        discountType: 'flat',
        discountValue: 0,
        discountAmount: 0,
        deliveryType: 'free',
        deliveryCharge: 0,
        grandTotal: 899,
        paymentMethod: 'cash',
        paymentStatus: 'paid',
        date: today,
        time: timeNow,
        createdAt: new Date().toISOString(),
      }
    ];

    sampleInvoices.forEach(inv => db.addInvoice(inv));

    setFragrances(db.getFragrances());
    setCustomers(db.getCustomers());
    setInvoices(db.getInvoices());
    setSettings(db.getSettings());
  };

  const handleInvoiceCreated = (invoice: Invoice) => {
    setInvoices(db.getInvoices());
    setCustomers(db.getCustomers());
    setFragrances(db.getFragrances());
  };

  const handleSelectCustomerForPOS = (customer: Customer) => {
    setActiveTab('pos');
  };

  const pendingCount = invoices.filter(i => i.paymentStatus === 'pending').length;

  // Compute live footer telemetry for Bento Dashboard
  const todayStr = new Date().toISOString().split('T')[0];
  const todayInvoices = invoices.filter(i => i.date === todayStr);
  const todayRevenue = todayInvoices.reduce((sum, inv) => sum + inv.grandTotal, 0);
  const totalOrdersCount = invoices.length;

  // Find top fragrance
  const fragCountMap: Record<string, number> = {};
  invoices.forEach(inv => {
    inv.items.forEach(item => {
      fragCountMap[item.fragranceName] = (fragCountMap[item.fragranceName] || 0) + item.quantity;
    });
  });
  const topFragranceName = Object.entries(fragCountMap).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Aventus Creed';

  return (
    <div className="min-h-screen bg-[#f8f7f2] text-[#1a1a1a] flex flex-col selection:bg-[#5A5A40] selection:text-white">
      {/* Top Brand Header & Navigation */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        settings={settings}
        onNewInvoice={() => setActiveTab('pos')}
        pendingInvoicesCount={pendingCount}
      />

      {/* Main Screen Views */}
      <main className="flex-1 pb-6">
        {activeTab === 'pos' && (
          <POSInvoiceBuilder
            fragrances={fragrances}
            customers={customers}
            settings={settings}
            onInvoiceCreated={handleInvoiceCreated}
            onViewInvoicePreview={setPreviewInvoice}
          />
        )}

        {activeTab === 'invoices' && (
          <InvoiceHistory
            invoices={invoices}
            settings={settings}
            onViewInvoice={setPreviewInvoice}
            onRefreshInvoices={() => setInvoices(db.getInvoices())}
          />
        )}

        {activeTab === 'customers' && (
          <CustomerDirectory
            customers={customers}
            invoices={invoices}
            onSelectCustomerForPOS={handleSelectCustomerForPOS}
            onRefreshCustomers={() => setCustomers(db.getCustomers())}
          />
        )}

        {activeTab === 'inventory' && (
          <InventoryManager
            fragrances={fragrances}
            onRefreshFragrances={() => setFragrances(db.getFragrances())}
          />
        )}

        {activeTab === 'analytics' && (
          <DashboardAnalytics
            invoices={invoices}
            customers={customers}
            fragrances={fragrances}
            settings={settings}
          />
        )}

        {activeTab === 'settings' && (
          <StoreSettingsModal
            settings={settings}
            onUpdateSettings={setSettings}
            onRefreshAllData={loadAllData}
          />
        )}
      </main>

      {/* Bento Grid Quick Telemetry Footer */}
      <footer className="border-t border-[#d1d1c4] bg-[#f8f7f2] py-3 px-3 sm:px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-[#5A5A40] text-white rounded-2xl p-3 sm:px-4 flex items-center justify-between shadow-sm">
            <span className="text-[10px] uppercase font-bold tracking-wider opacity-75">Total Orders</span>
            <span className="text-base sm:text-lg font-serif font-bold italic">{totalOrdersCount}</span>
          </div>
          <div className="bg-white border border-[#e5e5e5] rounded-2xl p-3 sm:px-4 flex items-center justify-between shadow-sm">
            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500">Today's Revenue</span>
            <span className="text-base sm:text-lg font-bold text-[#1a1a1a] font-cinzel">₹{todayRevenue.toLocaleString('en-IN')}</span>
          </div>
          <div className="bg-white border border-[#e5e5e5] rounded-2xl p-3 sm:px-4 flex items-center justify-between shadow-sm">
            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500">Top Seller</span>
            <span className="text-xs sm:text-sm font-bold text-[#5A5A40] truncate max-w-[120px]" title={topFragranceName}>
              {topFragranceName.replace(/^\d+\.\s*/, '')}
            </span>
          </div>
          <div className="bg-white border border-[#e5e5e5] rounded-2xl p-3 sm:px-4 flex items-center justify-between shadow-sm">
            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500">Sync Status</span>
            <span className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              ONLINE
            </span>
          </div>
        </div>
      </footer>

      {/* Invoice On-Screen Preview Modal */}
      {previewInvoice && (
        <InvoicePreviewModal
          invoice={previewInvoice}
          settings={settings}
          onClose={() => setPreviewInvoice(null)}
        />
      )}
    </div>
  );
}
