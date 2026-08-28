import React, { useRef, useState, useEffect } from 'react';
import { Invoice, StoreSettings } from '../types';
import { formatCurrency, numberToWordsINR } from '../utils/taxCalculator';
import { openWhatsAppShare } from '../utils/whatsappHelper';
import { generateInvoicePDF, getInvoicePDFBlob, openInvoicePDFInNewTab } from '../utils/pdfGenerator';
import {
  downloadInvoiceImage,
  copyInvoiceImageToClipboard,
  shareInvoiceWithWhatsAppAndImage,
} from '../utils/imageGenerator';
import {
  X,
  Share2,
  Download,
  Printer,
  FileImage,
  Copy,
  ExternalLink,
  CheckCircle2,
  FileText,
  Sparkles,
  Check,
  AlertCircle
} from 'lucide-react';

interface InvoicePreviewModalProps {
  invoice: Invoice;
  settings: StoreSettings;
  onClose: () => void;
}

export const InvoicePreviewModal: React.FC<InvoicePreviewModalProps> = ({
  invoice,
  settings,
  onClose,
}) => {
  const invoiceRef = useRef<HTMLDivElement>(null);
  const [viewMode, setViewMode] = useState<'receipt' | 'pdf'>('receipt');
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    // Generate live PDF Blob URL for in-modal preview
    try {
      const blob = getInvoicePDFBlob(invoice, settings);
      const url = URL.createObjectURL(blob);
      setPdfBlobUrl(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    } catch (e) {
      console.warn('PDF blob generation error:', e);
    }
  }, [invoice, settings]);

  const showToast = (message: string, type: 'success' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handlePrint = () => {
    window.print();
  };

  // 1. Download as Image (PNG)
  const handleDownloadImage = async () => {
    if (!invoiceRef.current) return;
    setIsProcessing(true);
    try {
      const success = await downloadInvoiceImage(invoiceRef.current, invoice.invoiceNumber, invoice.customerName);
      if (success) {
        showToast(`Invoice #${invoice.invoiceNumber} saved as high-res PNG image!`);
      } else {
        showToast('Could not save image. Try downloading PDF instead.', 'info');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsProcessing(false);
    }
  };

  // 2. Copy Image to Clipboard
  const handleCopyImage = async () => {
    if (!invoiceRef.current) return;
    setIsProcessing(true);
    try {
      const success = await copyInvoiceImageToClipboard(invoiceRef.current);
      if (success) {
        showToast('Invoice image copied to clipboard! Paste (Ctrl+V) directly in WhatsApp.');
      } else {
        showToast('Direct image copy not supported in this browser. Use "Save Image" instead.', 'info');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsProcessing(false);
    }
  };

  // 3. Share on WhatsApp with Image
  const handleWhatsAppWithImage = async () => {
    setIsProcessing(true);
    try {
      const res = await shareInvoiceWithWhatsAppAndImage(invoice, settings, invoiceRef.current);
      showToast(res.message);
    } catch (e) {
      console.error(e);
      openWhatsAppShare(invoice, settings);
    } finally {
      setIsProcessing(false);
    }
  };

  // 4. Download PDF
  const handleDownloadPDF = () => {
    generateInvoicePDF(invoice, settings);
    showToast(`Invoice #${invoice.invoiceNumber} PDF downloaded!`);
  };

  // 5. Open PDF in New Window
  const handleOpenPdfTab = () => {
    openInvoicePDFInNewTab(invoice, settings);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
      {/* Toast Notification inside modal */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#5A5A40] text-white font-bold text-xs shadow-2xl animate-bounce border border-white/20">
          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
          <span>{toast.message}</span>
        </div>
      )}

      <div className="relative w-full max-w-4xl bg-white border border-[#e5e5e5] rounded-3xl shadow-2xl overflow-hidden my-auto text-[#1a1a1a] flex flex-col max-h-[92vh]">
        {/* Action Header */}
        <div className="flex flex-col sm:flex-row items-center justify-between p-4 bg-[#f8f7f2] border-b border-[#d1d1c4] gap-3 no-print">
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-start">
            <div className="flex items-center gap-2">
              <span className="font-cinzel font-bold text-[#1a1a1a] text-base">
                Invoice #{invoice.invoiceNumber}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                invoice.paymentStatus === 'paid' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}>
                {invoice.paymentStatus.toUpperCase()}
              </span>
            </div>

            {/* Switch View Tabs */}
            <div className="flex items-center bg-white border border-[#d1d1c4] rounded-xl p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setViewMode('receipt')}
                className={`px-3 py-1 rounded-lg transition cursor-pointer flex items-center gap-1 ${
                  viewMode === 'receipt' ? 'bg-[#5A5A40] text-white shadow-sm' : 'text-gray-600 hover:text-black'
                }`}
              >
                <FileImage className="w-3 h-3" />
                Image & Receipt
              </button>
              <button
                type="button"
                onClick={() => setViewMode('pdf')}
                className={`px-3 py-1 rounded-lg transition cursor-pointer flex items-center gap-1 ${
                  viewMode === 'pdf' ? 'bg-[#5A5A40] text-white shadow-sm' : 'text-gray-600 hover:text-black'
                }`}
              >
                <FileText className="w-3 h-3" />
                PDF Document
              </button>
            </div>
          </div>

          {/* Action Buttons Toolbar */}
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            {/* WhatsApp with Image */}
            <button
              type="button"
              onClick={handleWhatsAppWithImage}
              disabled={isProcessing}
              title="Share invoice image & summary to WhatsApp"
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 transition active:scale-95 shadow-sm cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              WhatsApp Share
            </button>

            {/* Save / Download Image */}
            <button
              type="button"
              onClick={handleDownloadImage}
              disabled={isProcessing}
              title="Download high-resolution PNG image"
              className="px-3 py-1.5 rounded-xl bg-[#5A5A40] hover:bg-[#4a4a34] text-white font-bold text-xs flex items-center gap-1.5 transition active:scale-95 shadow-sm cursor-pointer"
            >
              <FileImage className="w-3.5 h-3.5" />
              Save Image (PNG)
            </button>

            {/* Copy Image to Clipboard */}
            <button
              type="button"
              onClick={handleCopyImage}
              disabled={isProcessing}
              title="Copy invoice image to clipboard to paste in WhatsApp"
              className="px-2.5 py-1.5 rounded-xl bg-white border border-[#d1d1c4] hover:bg-stone-100 text-stone-800 font-bold text-xs flex items-center gap-1 transition active:scale-95 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-[#5A5A40]" />
              <span className="hidden md:inline">Copy Image</span>
            </button>

            {/* Download PDF */}
            <button
              type="button"
              onClick={handleDownloadPDF}
              title="Download standard PDF Tax Invoice"
              className="px-3 py-1.5 rounded-xl bg-white border border-[#d1d1c4] hover:bg-stone-100 text-stone-800 font-bold text-xs flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#5A5A40]" />
              PDF
            </button>

            {/* Print */}
            <button
              type="button"
              onClick={handlePrint}
              title="Print Tax Invoice"
              className="p-1.5 rounded-xl bg-white border border-[#d1d1c4] hover:bg-stone-100 text-stone-800 font-bold text-xs transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
            </button>

            {/* Close */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white border border-[#d1d1c4] text-gray-500 hover:text-black cursor-pointer ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body: Receipt / Image View vs. PDF View */}
        <div className="p-4 sm:p-6 bg-[#f4f2eb] overflow-y-auto flex-1 flex justify-center">
          {viewMode === 'receipt' ? (
            /* Printable & Captureable Tax Invoice Sheet */
            <div
              ref={invoiceRef}
              id="printable-invoice"
              className="w-full max-w-2xl bg-white rounded-2xl p-6 sm:p-8 border border-[#d1d1c4] shadow-lg text-[#1a1a1a] font-sans space-y-5"
            >
              {/* Brand Header */}
              <div className="text-center pb-4 border-b-2 border-[#5A5A40]">
                <h2 className="text-2xl font-bold font-cinzel text-[#1a1a1a] tracking-wider uppercase">
                  {settings.storeName || 'Al Jabbar Fragrances'}
                </h2>
                <p className="text-xs text-gray-600 italic mt-0.5">
                  {settings.tagline || 'Premium Artisan Inspired Perfumes'}
                </p>
                <p className="text-[11px] text-gray-500 mt-1 max-w-lg mx-auto leading-relaxed">
                  {settings.addressLine1}, {settings.addressLine2 ? settings.addressLine2 + ', ' : ''}{settings.city} - {settings.pincode}
                </p>
                <p className="text-[11px] text-gray-600 mt-0.5 font-medium">
                  Tel & WhatsApp: <strong>{settings.phone}</strong> | GSTIN: <strong>{settings.gstin}</strong>
                </p>
                <div className="inline-block mt-3 px-4 py-1 rounded-xl bg-[#5A5A40] text-white font-bold text-xs font-cinzel tracking-widest shadow-sm">
                  TAX INVOICE / CASH BILL
                </div>
              </div>

              {/* Customer & Invoice Meta */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="space-y-1 p-3.5 rounded-2xl bg-[#f8f7f2] border border-[#e5e5e5]">
                  <span className="text-[10px] uppercase font-bold text-[#5A5A40]">Billed To:</span>
                  <p className="font-bold text-[#1a1a1a] text-sm">{invoice.customerName || 'Walk-in Customer'}</p>
                  <p className="text-gray-600">Contact: <strong className="font-mono">{invoice.customerPhone || 'N/A'}</strong></p>
                  {invoice.customerAddress && (
                    <p className="text-gray-500 text-[11px]">{invoice.customerAddress}, {invoice.customerCity || ''}</p>
                  )}
                </div>

                <div className="space-y-1 p-3.5 rounded-2xl bg-[#f8f7f2] border border-[#e5e5e5] text-right">
                  <span className="text-[10px] uppercase font-bold text-[#5A5A40]">Invoice Details:</span>
                  <p className="font-bold text-[#5A5A40] font-mono text-sm">#{invoice.invoiceNumber}</p>
                  <p className="text-gray-600">Date: {invoice.date} {invoice.time ? `| ${invoice.time}` : ''}</p>
                  <p className="text-gray-600">Payment: <strong className="uppercase">{invoice.paymentMethod}</strong> ({invoice.paymentStatus.toUpperCase()})</p>
                  <p className="text-gray-600">Delivery: <strong className="uppercase">{invoice.deliveryType}</strong></p>
                </div>
              </div>

              {/* Items Table */}
              <div className="overflow-x-auto rounded-2xl border border-[#d1d1c4]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#5A5A40] text-white border-b border-[#5A5A40]">
                      <th className="p-2.5 text-center w-8 font-bold">#</th>
                      <th className="p-2.5 font-bold">Description of Goods</th>
                      <th className="p-2.5 text-center font-bold">Size</th>
                      <th className="p-2.5 text-center font-bold">HSN</th>
                      <th className="p-2.5 text-center font-bold">Qty</th>
                      <th className="p-2.5 text-right font-bold">Rate</th>
                      <th className="p-2.5 text-right font-bold">Taxable</th>
                      <th className="p-2.5 text-right font-bold">CGST 9%</th>
                      <th className="p-2.5 text-right font-bold">SGST 9%</th>
                      <th className="p-2.5 text-right font-bold">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e5e5e5] text-gray-700">
                    {invoice.items.map((item, idx) => (
                      <tr key={item.id || idx} className="hover:bg-stone-50">
                        <td className="p-2.5 text-center font-mono text-gray-400 font-bold">{idx + 1}</td>
                        <td className="p-2.5">
                          <span className="font-bold text-[#1a1a1a]">{item.fragranceName}</span>
                          {item.comboDetails && (
                            <div className="text-[10px] text-gray-500 mt-0.5 space-y-0.5">
                              {item.comboDetails.bottles.map((b, bIdx) => (
                                <div key={bIdx} className="text-stone-600">
                                  ↳ {b.slotLabel}: <strong>{b.fragranceName}</strong> ({b.size})
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="p-2.5 text-center uppercase font-mono font-bold text-xs">{item.size}</td>
                        <td className="p-2.5 text-center font-mono text-gray-400">3303</td>
                        <td className="p-2.5 text-center font-mono font-bold text-[#1a1a1a]">{item.quantity}</td>
                        <td className="p-2.5 text-right font-mono">₹{item.unitPrice.toFixed(2)}</td>
                        <td className="p-2.5 text-right font-mono">₹{item.taxableAmount.toFixed(2)}</td>
                        <td className="p-2.5 text-right font-mono text-gray-600">₹{item.cgstAmount.toFixed(2)}</td>
                        <td className="p-2.5 text-right font-mono text-gray-600">₹{item.sgstAmount.toFixed(2)}</td>
                        <td className="p-2.5 text-right font-mono font-bold text-[#5A5A40]">₹{item.totalAmount.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Calculation Ledger & Amount in Words */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-1">
                <div className="space-y-2 p-4 rounded-2xl bg-[#f8f7f2] border border-[#e5e5e5] flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400 block">Amount in Words:</span>
                    <p className="text-xs text-[#5A5A40] font-bold italic mt-0.5 leading-relaxed">
                      {numberToWordsINR(invoice.grandTotal)}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#d1d1c4] text-[11px] text-gray-600 space-y-1">
                    <p>Bank & UPI ID: <strong className="text-[#1a1a1a] font-mono">{settings.upiId}</strong> ({settings.upiName})</p>
                    <p>Status: <strong className="text-emerald-700 font-bold">{invoice.paymentStatus.toUpperCase()}</strong> via {invoice.paymentMethod.toUpperCase()}</p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#f8f7f2] border border-[#e5e5e5] space-y-1.5 text-xs">
                  <div className="flex justify-between text-gray-600">
                    <span>Taxable Amount (Excl. Tax):</span>
                    <span className="font-mono font-semibold">₹{invoice.subtotalTaxable.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-gray-500">
                    <span>CGST (9%):</span>
                    <span className="font-mono">₹{invoice.cgstTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-gray-500">
                    <span>SGST (9%):</span>
                    <span className="font-mono">₹{invoice.sgstTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[#5A5A40] font-semibold">
                    <span>Total 18% GST:</span>
                    <span className="font-mono">₹{invoice.gstTotal.toFixed(2)}</span>
                  </div>
                  {invoice.discountAmount > 0 && (
                    <div className="flex justify-between text-rose-600 font-semibold">
                      <span>Discount:</span>
                      <span className="font-mono">-₹{invoice.discountAmount.toFixed(2)}</span>
                    </div>
                  )}
                  {invoice.deliveryCharge > 0 && (
                    <div className="flex justify-between text-stone-700 font-semibold">
                      <span>Delivery Charges:</span>
                      <span className="font-mono">+₹{invoice.deliveryCharge.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-[#d1d1c4] flex justify-between font-bold text-sm bg-[#5A5A40] text-white p-2.5 rounded-xl shadow-sm mt-2">
                    <span className="font-cinzel">GRAND TOTAL:</span>
                    <span className="font-cinzel font-bold text-lg text-amber-200">
                      {formatCurrency(invoice.grandTotal)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Disclaimer & Footer */}
              <div className="pt-4 border-t border-[#e5e5e5] text-center space-y-1.5">
                <p className="text-[10px] text-gray-500 italic max-w-lg mx-auto">
                  {settings.disclaimer || 'Al Jabbar Fragrances are independently crafted inspired interpretations and are not the original products of the referenced brands.'}
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-between text-[10px] text-gray-500 pt-2 border-t border-dashed border-[#d1d1c4]">
                  <span>For re-orders & queries, WhatsApp: <strong>{settings.phone}</strong></span>
                  <span className="font-bold text-[#5A5A40]">For {settings.storeName || 'Al Jabbar Fragrances'} (Authorized Signatory)</span>
                </div>
              </div>
            </div>
          ) : (
            /* Live Embedded PDF Viewer Tab */
            <div className="w-full h-[650px] bg-stone-100 rounded-2xl overflow-hidden border border-[#d1d1c4] flex flex-col items-center justify-center p-2">
              {pdfBlobUrl ? (
                <div className="w-full h-full flex flex-col">
                  <div className="p-2 bg-white border-b border-[#e5e5e5] flex items-center justify-between text-xs">
                    <span className="text-gray-500 font-medium">Standard A4 Tax Invoice PDF Preview</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleOpenPdfTab}
                        className="px-2.5 py-1 rounded-lg bg-[#f8f7f2] border border-[#d1d1c4] text-[#5A5A40] font-bold flex items-center gap-1 hover:bg-stone-200 cursor-pointer"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Open in New Tab
                      </button>
                      <button
                        onClick={handleDownloadPDF}
                        className="px-2.5 py-1 rounded-lg bg-[#5A5A40] text-white font-bold flex items-center gap-1 hover:bg-[#4a4a34] cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        Download
                      </button>
                    </div>
                  </div>
                  <iframe
                    src={pdfBlobUrl}
                    title="PDF Invoice Preview"
                    className="w-full flex-1 border-0 rounded-b-xl"
                  />
                </div>
              ) : (
                <div className="text-center p-6 space-y-3">
                  <FileText className="w-12 h-12 text-[#5A5A40] mx-auto animate-pulse" />
                  <p className="text-sm font-semibold text-gray-700">Loading PDF document preview...</p>
                  <button
                    onClick={handleDownloadPDF}
                    className="px-4 py-2 bg-[#5A5A40] text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Download Direct PDF
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
