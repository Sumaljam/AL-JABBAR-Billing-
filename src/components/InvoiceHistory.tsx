import React, { useState } from 'react';
import { Invoice, StoreSettings } from '../types';
import { formatCurrency } from '../utils/taxCalculator';
import { openWhatsAppShare } from '../utils/whatsappHelper';
import { generateInvoicePDF } from '../utils/pdfGenerator';
import { exportInvoicesToExcel } from '../utils/excelExporter';
import { db } from '../utils/cryptoStorage';
import {
  FileText,
  Search,
  Download,
  Share2,
  Eye,
  Trash2,
  Calendar,
  CheckCircle2,
  Clock,
  ArrowUpDown,
  Filter,
  Check
} from 'lucide-react';

interface InvoiceHistoryProps {
  invoices: Invoice[];
  settings: StoreSettings;
  onViewInvoice: (invoice: Invoice) => void;
  onRefreshInvoices: () => void;
}

export const InvoiceHistory: React.FC<InvoiceHistoryProps> = ({
  invoices,
  settings,
  onViewInvoice,
  onRefreshInvoices,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'pending'>('all');
  const [dateFilter, setDateFilter] = useState<string>('');

  const filteredInvoices = invoices.filter(inv => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.customerName.toLowerCase().includes(q) ||
      inv.customerPhone.includes(q);

    const matchesStatus = statusFilter === 'all' || inv.paymentStatus === statusFilter;
    const matchesDate = !dateFilter || inv.date === dateFilter;

    return matchesSearch && matchesStatus && matchesDate;
  });

  const totalInvoicedAmount = filteredInvoices.reduce((sum, i) => sum + i.grandTotal, 0);
  const totalGstCollected = filteredInvoices.reduce((sum, i) => sum + i.gstTotal, 0);

  const handleDeleteInvoice = (id: string) => {
    if (confirm('Are you sure you want to delete this invoice?')) {
      db.deleteInvoice(id);
      onRefreshInvoices();
    }
  };

  const handleTogglePaymentStatus = (inv: Invoice) => {
    const newStatus = inv.paymentStatus === 'paid' ? 'pending' : 'paid';
    const updated: Invoice = { ...inv, paymentStatus: newStatus };
    db.addInvoice(updated);
    onRefreshInvoices();
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 space-y-4">
      {/* Metrics Summary Row - Bento Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="p-5 rounded-3xl bg-white border border-[#e5e5e5] flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Invoices Found</p>
            <p className="text-2xl font-bold font-cinzel text-[#1a1a1a] mt-1">{filteredInvoices.length}</p>
          </div>
          <div className="p-3 rounded-2xl bg-[#5A5A40] text-white">
            <FileText className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-[#e5e5e5] flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Total Invoiced (Incl. GST)</p>
            <p className="text-2xl font-bold font-cinzel text-[#5A5A40] mt-1">{formatCurrency(totalInvoicedAmount)}</p>
          </div>
          <div className="p-3 rounded-2xl bg-[#f8f7f2] border border-[#d1d1c4] text-[#5A5A40]">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-[#e5e5e5] flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">18% GST Accounted</p>
            <p className="text-2xl font-bold font-cinzel text-[#1a1a1a] mt-1">{formatCurrency(totalGstCollected)}</p>
          </div>
          <div className="p-3 rounded-2xl bg-[#f8f7f2] border border-[#d1d1c4] text-[#5A5A40]">
            <Filter className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Action Bar */}
      <div className="p-5 rounded-3xl bg-white border border-[#e5e5e5] space-y-4 shadow-sm">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-gray-400" />
            <input
              type="text"
              placeholder="Search by invoice #, customer or phone..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#f8f7f2] border border-[#d1d1c4] rounded-2xl text-[#1a1a1a] placeholder-gray-400 focus:outline-none focus:border-[#5A5A40] focus:bg-white transition"
            />
          </div>

          {/* Filters & Export */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as any)}
              className="bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl px-3 py-2 text-xs text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] cursor-pointer"
            >
              <option value="all">All Status</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
            </select>

            <input
              type="date"
              value={dateFilter}
              onChange={e => setDateFilter(e.target.value)}
              className="bg-[#f8f7f2] border border-[#d1d1c4] rounded-xl px-3 py-2 text-xs text-[#1a1a1a] focus:outline-none focus:border-[#5A5A40] cursor-pointer"
            >
            </input>

            {dateFilter && (
              <button
                onClick={() => setDateFilter('')}
                className="text-xs text-gray-500 hover:text-black underline cursor-pointer"
              >
                Clear Date
              </button>
            )}

            <button
              onClick={() => exportInvoicesToExcel(filteredInvoices)}
              className="px-4 py-2 rounded-xl bg-[#5A5A40] hover:bg-[#4a4a34] text-white font-bold text-xs flex items-center gap-1.5 transition active:scale-95 shadow-sm cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export Excel (.xlsx)
            </button>
          </div>
        </div>

        {/* Invoices Table */}
        <div className="overflow-x-auto rounded-2xl border border-[#e5e5e5]">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#f8f7f2] text-[#1a1a1a] border-b border-[#e5e5e5] font-cinzel">
                <th className="p-3.5 font-bold">Invoice #</th>
                <th className="p-3.5 font-bold">Date</th>
                <th className="p-3.5 font-bold">Customer</th>
                <th className="p-3.5 font-bold">Items</th>
                <th className="p-3.5 text-right font-bold">Taxable</th>
                <th className="p-3.5 text-right font-bold">GST 18%</th>
                <th className="p-3.5 text-right font-bold">Grand Total</th>
                <th className="p-3.5 text-center font-bold">Status</th>
                <th className="p-3.5 text-center font-bold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e5e5] text-gray-700">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-gray-400">
                    <FileText className="w-8 h-8 mx-auto text-gray-300 mb-2" />
                    <p className="text-sm font-medium">No invoices match your search</p>
                  </td>
                </tr>
              ) : (
                filteredInvoices.map(inv => (
                  <tr key={inv.id} className="hover:bg-stone-50 transition">
                    <td className="p-3.5 font-mono font-bold text-[#5A5A40]">
                      #{inv.invoiceNumber}
                    </td>
                    <td className="p-3.5 text-gray-500 whitespace-nowrap">
                      {inv.date} <span className="text-[10px] block text-gray-400">{inv.time}</span>
                    </td>
                    <td className="p-3.5">
                      <p className="font-bold text-[#1a1a1a]">{inv.customerName}</p>
                      <p className="text-[10px] text-gray-500 font-mono">{inv.customerPhone}</p>
                    </td>
                    <td className="p-3.5 text-gray-600 font-medium">
                      {inv.items.reduce((s, i) => s + i.quantity, 0)} bottles
                    </td>
                    <td className="p-3.5 text-right font-mono text-gray-600">
                      ₹{inv.subtotalTaxable.toFixed(2)}
                    </td>
                    <td className="p-3.5 text-right font-mono text-gray-600">
                      ₹{inv.gstTotal.toFixed(2)}
                    </td>
                    <td className="p-3.5 text-right font-mono font-bold text-[#5A5A40]">
                      {formatCurrency(inv.grandTotal)}
                    </td>
                    <td className="p-3.5 text-center">
                      <button
                        onClick={() => handleTogglePaymentStatus(inv)}
                        title="Click to toggle status"
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border transition cursor-pointer ${
                          inv.paymentStatus === 'paid'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                        }`}
                      >
                        {inv.paymentStatus.toUpperCase()}
                      </button>
                    </td>
                    <td className="p-3.5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => openWhatsAppShare(inv, settings)}
                          className="p-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition cursor-pointer"
                          title="Share on WhatsApp"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => generateInvoicePDF(inv, settings)}
                          className="p-2 rounded-xl bg-[#5A5A40]/10 text-[#5A5A40] hover:bg-[#5A5A40]/20 border border-[#5A5A40]/20 transition cursor-pointer"
                          title="Download PDF"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onViewInvoice(inv)}
                          className="p-2 rounded-xl bg-[#f8f7f2] border border-[#d1d1c4] text-gray-700 hover:bg-stone-200 transition cursor-pointer"
                          title="View Invoice"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteInvoice(inv.id)}
                          className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 transition cursor-pointer"
                          title="Delete Invoice"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
