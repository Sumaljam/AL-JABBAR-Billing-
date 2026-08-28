import React, { useState, useRef, useEffect } from 'react';
import { StoreSettings } from '../types';
import { db } from '../utils/cryptoStorage';
import { googleSheetsService } from '../utils/googleSheetsService';
import {
  Settings,
  Save,
  Download,
  Upload,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Building,
  CreditCard,
  Truck,
  FileText,
  Phone,
  Table,
  ExternalLink,
  CloudUpload,
  Database,
  Check
} from 'lucide-react';

interface StoreSettingsProps {
  settings: StoreSettings;
  onUpdateSettings: (newSettings: StoreSettings) => void;
  onRefreshAllData: () => void;
}

export const StoreSettingsModal: React.FC<StoreSettingsProps> = ({
  settings,
  onUpdateSettings,
  onRefreshAllData,
}) => {
  const [formData, setFormData] = useState<StoreSettings>({ ...settings });
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Google Sheets state
  const [sheetId, setSheetId] = useState<string | null>(googleSheetsService.getSpreadsheetId());
  const [sheetUrl, setSheetUrl] = useState<string | null>(googleSheetsService.getSpreadsheetUrl());
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(googleSheetsService.getLastSync());
  const [isSyncingSheets, setIsSyncingSheets] = useState(false);
  const [sheetStatusMsg, setSheetStatusMsg] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    db.saveSettings(formData);
    onUpdateSettings(formData);
    showToast('Store settings saved successfully!');
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Synchronize entire database (Invoices, Inventory, Customers) to Google Sheets
  const handleSyncToGoogleSheets = async () => {
    setIsSyncingSheets(true);
    setSheetStatusMsg('Connecting to Google Sheets & synchronizing data...');
    try {
      const allInvoices = db.getInvoices();
      const allFragrances = db.getFragrances();
      const allCustomers = db.getCustomers();

      const result = await googleSheetsService.syncAllDataToGoogleSheets(
        allInvoices,
        allFragrances,
        allCustomers,
        formData
      );

      setSheetId(googleSheetsService.getSpreadsheetId());
      setSheetUrl(result.spreadsheetUrl);
      const updatedTime = googleSheetsService.getLastSync();
      setLastSyncTime(updatedTime);
      setSheetStatusMsg(`All ${allInvoices.length} invoices, ${allFragrances.length} perfumes, and ${allCustomers.length} customers synced to Google Sheets!`);
      showToast('Synced with Google Sheets!');
    } catch (err: any) {
      console.error('Google Sheets Sync error:', err);
      setSheetStatusMsg(`Sync error: ${err.message || 'Could not connect'}. Please try again.`);
    } finally {
      setIsSyncingSheets(false);
    }
  };

  const handleDisconnectSheets = () => {
    if (confirm('Disconnect Google Sheets sync? (Your data in Google Sheets will remain intact)')) {
      googleSheetsService.disconnect();
      setSheetId(null);
      setSheetUrl(null);
      setLastSyncTime(null);
      setSheetStatusMsg(null);
      showToast('Google Sheets disconnected.');
    }
  };

  const handleExportBackup = () => {
    const jsonStr = db.exportBackupJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Al_Jabbar_Backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Encrypted database backup downloaded!');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const res = db.importBackupJSON(content);
      if (res.success) {
        onRefreshAllData();
        showToast('Database restored successfully from backup!');
      } else {
        alert(res.message);
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleReset = () => {
    if (confirm('WARNING: This will reset invoices and customers to factory default. Are you sure?')) {
      db.resetToDefault();
      onRefreshAllData();
      showToast('Database reset to defaults.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-4 space-y-4 text-[#1a1a1a]">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#5A5A40] text-white font-bold text-xs shadow-2xl animate-bounce">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="p-5 rounded-3xl bg-white border border-[#e5e5e5] flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-[#5A5A40] text-white">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold font-cinzel text-[#1a1a1a]">
              Store Profile & Database Sync Settings
            </h2>
            <p className="text-xs text-gray-500">
              Configure registered business details, Google Sheets live cloud database, UPI, delivery, and backup vault
            </p>
          </div>
        </div>
      </div>

      {/* NEW: Google Sheets Cloud Database Integration Card */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-emerald-900 to-[#5A5A40] text-white space-y-4 shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20">
              <Table className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base font-cinzel tracking-wide">
                  Google Sheets Live Cloud Database
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-400/20 text-emerald-200 border border-emerald-400/30">
                  REAL-TIME SYNC
                </span>
              </div>
              <p className="text-xs text-emerald-100/80 mt-0.5">
                Automatically stores all your sales invoices, customer directory, and catalogue in your personal Google Sheets
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {sheetUrl && (
              <a
                href={sheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-xs flex items-center gap-1.5 backdrop-blur-sm transition border border-white/30 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Live Sheet
              </a>
            )}

            <button
              type="button"
              onClick={handleSyncToGoogleSheets}
              disabled={isSyncingSheets}
              className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-900 font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition active:scale-95 cursor-pointer disabled:opacity-50"
            >
              <CloudUpload className={`w-4 h-4 ${isSyncingSheets ? 'animate-bounce' : ''}`} />
              {isSyncingSheets ? 'Syncing...' : sheetId ? 'Sync All Data Now' : 'Connect & Create Google Sheet'}
            </button>
          </div>
        </div>

        {/* Sync Status Banner */}
        {sheetStatusMsg && (
          <div className="p-3 rounded-2xl bg-black/20 border border-white/10 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{sheetStatusMsg}</span>
          </div>
        )}

        {lastSyncTime && (
          <div className="flex flex-wrap items-center justify-between text-[11px] text-emerald-100/75 pt-2 border-t border-white/10">
            <span>Last Synced: <strong>{lastSyncTime}</strong></span>
            {sheetId && (
              <button
                type="button"
                onClick={handleDisconnectSheets}
                className="text-xs text-rose-300 hover:underline cursor-pointer"
              >
                Disconnect Sheet
              </button>
            )}
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        {/* Section 1: Business Identity & Contact */}
        <div className="p-5 sm:p-6 rounded-3xl bg-white border border-[#e5e5e5] space-y-4 shadow-sm">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#5A5A40] flex items-center gap-2">
            <Building className="w-4 h-4" /> Business Identity & Header Information
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <div>
              <label className="block text-gray-500 font-medium mb-1">Store / Business Name</label>
              <input
                type="text"
                value={formData.storeName}
                onChange={e => setFormData({ ...formData, storeName: e.target.value })}
                className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white font-semibold"
              />
            </div>

            <div>
              <label className="block text-gray-500 font-medium mb-1">Brand Tagline</label>
              <input
                type="text"
                value={formData.tagline}
                onChange={e => setFormData({ ...formData, tagline: e.target.value })}
                className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-gray-500 font-medium mb-1">GSTIN Number (18% GST Compliance)</label>
              <input
                type="text"
                value={formData.gstin}
                onChange={e => setFormData({ ...formData, gstin: e.target.value })}
                className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-gray-500 font-medium mb-1">Contact & WhatsApp Phone</label>
              <input
                type="text"
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-gray-500 font-medium mb-1">Address Line 1</label>
              <input
                type="text"
                value={formData.addressLine1}
                onChange={e => setFormData({ ...formData, addressLine1: e.target.value })}
                className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-gray-500 font-medium mb-1">Address Line 2 / Landmark</label>
              <input
                type="text"
                value={formData.addressLine2}
                onChange={e => setFormData({ ...formData, addressLine2: e.target.value })}
                className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-gray-500 font-medium mb-1">City & State</label>
              <input
                type="text"
                value={formData.city}
                onChange={e => setFormData({ ...formData, city: e.target.value })}
                className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-gray-500 font-medium mb-1">Pincode</label>
              <input
                type="text"
                value={formData.pincode}
                onChange={e => setFormData({ ...formData, pincode: e.target.value })}
                className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white font-mono"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Financials & Sequential Invoicing */}
        <div className="p-5 sm:p-6 rounded-3xl bg-white border border-[#e5e5e5] space-y-4 shadow-sm">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#5A5A40] flex items-center gap-2">
            <CreditCard className="w-4 h-4" /> Financials, Sequence & UPI Payment
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <div>
              <label className="block text-gray-500 font-medium mb-1">UPI ID (Printed on Invoices & WhatsApp)</label>
              <input
                type="text"
                value={formData.upiId}
                onChange={e => setFormData({ ...formData, upiId: e.target.value })}
                className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white font-mono"
              />
            </div>

            <div>
              <label className="block text-gray-500 font-medium mb-1">UPI Payee Name</label>
              <input
                type="text"
                value={formData.upiName}
                onChange={e => setFormData({ ...formData, upiName: e.target.value })}
                className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-gray-500 font-medium mb-1">Invoice Number Prefix</label>
              <input
                type="text"
                value={formData.invoicePrefix}
                onChange={e => setFormData({ ...formData, invoicePrefix: e.target.value })}
                className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white font-mono"
              />
            </div>

            <div>
              <label className="block text-gray-500 font-medium mb-1">Next Sequence Number</label>
              <input
                type="number"
                value={formData.nextInvoiceNumber}
                onChange={e => setFormData({ ...formData, nextInvoiceNumber: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] focus:bg-white font-mono"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Legal Disclaimer */}
        <div className="p-5 sm:p-6 rounded-3xl bg-white border border-[#e5e5e5] space-y-3 shadow-sm">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#5A5A40] flex items-center gap-2">
            <FileText className="w-4 h-4" /> Legal Fragrance Disclaimer
          </h3>
          <textarea
            rows={2}
            value={formData.disclaimer}
            onChange={e => setFormData({ ...formData, disclaimer: e.target.value })}
            className="w-full p-3 bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl text-xs text-gray-700 focus:outline-none focus:border-[#5A5A40] focus:bg-white italic"
          />
        </div>

        {/* Save Settings Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-[#5A5A40] hover:bg-[#4a4a34] text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-sm transition active:scale-95 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Save Store Settings
          </button>
        </div>
      </form>

      {/* Section 4: Data Security, Vault Backup & Restore */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white border border-[#e5e5e5] space-y-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#5A5A40]" />
            <div>
              <h3 className="font-bold text-sm text-[#1a1a1a] font-cinzel">
                Offline Encrypted Database & Backup Vault
              </h3>
              <p className="text-xs text-gray-500">
                Sensitive client data and invoices are securely saved locally with zero external leaks
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#e5e5e5]">
          <button
            type="button"
            onClick={handleExportBackup}
            className="px-4 py-2.5 rounded-xl bg-[#f8f7f2] hover:bg-stone-200 text-stone-800 border border-[#d1d1c4] text-xs font-bold flex items-center gap-2 transition active:scale-95 cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#5A5A40]" />
            Download Full Backup JSON
          </button>

          <label className="px-4 py-2.5 rounded-xl bg-[#f8f7f2] hover:bg-stone-200 text-stone-800 border border-[#d1d1c4] text-xs font-bold flex items-center gap-2 transition active:scale-95 cursor-pointer">
            <Upload className="w-4 h-4 text-emerald-700" />
            Restore from Backup File
            <input
              type="file"
              ref={fileInputRef}
              accept=".json"
              onChange={handleImportBackup}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-2 transition active:scale-95 ml-auto cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Factory Reset
          </button>
        </div>
      </div>
    </div>
  );
};
