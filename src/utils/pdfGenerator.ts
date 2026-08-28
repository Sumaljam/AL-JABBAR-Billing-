import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Invoice, StoreSettings } from '../types';
import { formatCurrency, numberToWordsINR } from './taxCalculator';

export function createInvoicePDFDoc(invoice: Invoice, settings: StoreSettings): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Luxury Gold / Charcoal Theme Colors
  const primaryColor = [26, 26, 26]; // #1a1a1a
  const accentGold = [180, 130, 45]; // #b4822d
  const subtleGray = [100, 100, 100];
  const bgLight = [250, 248, 245];

  // Outer Border
  doc.setDrawColor(accentGold[0], accentGold[1], accentGold[2]);
  doc.setLineWidth(0.8);
  doc.rect(8, 8, pageWidth - 16, pageHeight - 16);

  doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setLineWidth(0.2);
  doc.rect(9.5, 9.5, pageWidth - 19, pageHeight - 19);

  // Top Header Banner
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(10, 10, pageWidth - 20, 28, 'F');

  // Brand Name
  doc.setTextColor(235, 185, 95); // Light Gold
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(settings.storeName || 'AL JABBAR FRAGRANCES', pageWidth / 2, 19, { align: 'center' });

  // Tagline
  doc.setTextColor(220, 220, 220);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.text(settings.tagline || 'Premium Artisan Inspired Perfumes', pageWidth / 2, 25, { align: 'center' });

  doc.setTextColor(180, 180, 180);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(`${settings.addressLine1}, ${settings.city} - ${settings.pincode} | Tel: ${settings.phone} | GSTIN: ${settings.gstin}`, pageWidth / 2, 31, { align: 'center' });

  // Title Box
  doc.setFillColor(bgLight[0], bgLight[1], bgLight[2]);
  doc.rect(10, 39, pageWidth - 20, 9, 'F');
  doc.setDrawColor(220, 200, 170);
  doc.setLineWidth(0.3);
  doc.line(10, 48, pageWidth - 10, 48);

  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('TAX INVOICE / CASH BILL', pageWidth / 2, 45, { align: 'center' });

  // Invoice & Customer Info Grid (Two Columns)
  const leftX = 14;
  const rightX = pageWidth / 2 + 5;
  let currentY = 54;

  // Left Column - Billed To
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(accentGold[0], accentGold[1], accentGold[2]);
  doc.text('BILLED TO (CUSTOMER DETAILS):', leftX, currentY);

  currentY += 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text(invoice.customerName || 'Walk-in Customer', leftX, currentY);

  currentY += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(subtleGray[0], subtleGray[1], subtleGray[2]);
  doc.text(`Contact: ${invoice.customerPhone || 'N/A'}`, leftX, currentY);

  if (invoice.customerAddress) {
    currentY += 4;
    doc.text(`Address: ${invoice.customerAddress}, ${invoice.customerCity || ''}`, leftX, currentY, { maxWidth: 80 });
  }

  // Right Column - Invoice Meta
  let rY = 54;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(accentGold[0], accentGold[1], accentGold[2]);
  doc.text('INVOICE METRICS:', rightX, rY);

  rY += 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text(`Invoice No: #${invoice.invoiceNumber}`, rightX, rY);

  rY += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(subtleGray[0], subtleGray[1], subtleGray[2]);
  doc.text(`Date & Time: ${invoice.date} ${invoice.time ? `| ${invoice.time}` : ''}`, rightX, rY);

  rY += 4.5;
  doc.text(`Payment: ${invoice.paymentMethod.toUpperCase()} (${invoice.paymentStatus.toUpperCase()})`, rightX, rY);

  rY += 4.5;
  doc.text(`Delivery: ${invoice.deliveryType.toUpperCase()}`, rightX, rY);

  const startTableY = Math.max(currentY, rY) + 7;

  // Items Table
  const tableRows = invoice.items.map((item, index) => {
    let itemName = item.fragranceName;
    if (item.comboDetails) {
      const breakdown = item.comboDetails.bottles.map(b => `${b.slotLabel}: ${b.fragranceName} (${b.size})`).join('\n');
      itemName = `${item.fragranceName}\n[Combo Set]\n${breakdown}`;
    }

    return [
      (index + 1).toString(),
      itemName,
      item.size.toUpperCase(),
      '3303', // HSN for Perfumes
      item.quantity.toString(),
      `₹${item.unitPrice.toFixed(2)}`,
      `₹${item.taxableAmount.toFixed(2)}`,
      `₹${item.cgstAmount.toFixed(2)}`,
      `₹${item.sgstAmount.toFixed(2)}`,
      `₹${item.totalAmount.toFixed(2)}`,
    ];
  });

  autoTable(doc, {
    startY: startTableY,
    margin: { left: 10, right: 10 },
    head: [[
      '#',
      'Description of Goods',
      'Size',
      'HSN',
      'Qty',
      'Rate (₹)',
      'Taxable (₹)',
      'CGST 9%',
      'SGST 9%',
      'Total (₹)'
    ]],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [35, 35, 35],
      textColor: [240, 240, 240],
      fontSize: 7.5,
      fontStyle: 'bold',
      halign: 'center',
      cellPadding: 2,
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 7 },
      1: { halign: 'left', cellWidth: 'auto' },
      2: { halign: 'center', cellWidth: 15 },
      3: { halign: 'center', cellWidth: 12 },
      4: { halign: 'center', cellWidth: 10 },
      5: { halign: 'right', cellWidth: 16 },
      6: { halign: 'right', cellWidth: 18 },
      7: { halign: 'right', cellWidth: 16 },
      8: { halign: 'right', cellWidth: 16 },
      9: { halign: 'right', cellWidth: 20, fontStyle: 'bold' },
    },
    styles: {
      fontSize: 7.5,
      cellPadding: 2,
      textColor: [30, 30, 30],
      lineColor: [220, 220, 220],
    },
  });

  const finalY = (doc as any).lastAutoTable?.finalY || 140;

  // Calculation Summary Box (Right aligned)
  const summaryBoxWidth = 85;
  const summaryBoxX = pageWidth - 10 - summaryBoxWidth;
  let sumY = finalY + 4;

  doc.setFillColor(bgLight[0], bgLight[1], bgLight[2]);
  doc.rect(summaryBoxX, sumY, summaryBoxWidth, 42, 'F');
  doc.setDrawColor(210, 190, 160);
  doc.rect(summaryBoxX, sumY, summaryBoxWidth, 42, 'S');

  sumY += 5;
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(subtleGray[0], subtleGray[1], subtleGray[2]);

  doc.text('Taxable Amount (Excl. Tax):', summaryBoxX + 3, sumY);
  doc.text(`₹${invoice.subtotalTaxable.toFixed(2)}`, summaryBoxX + summaryBoxWidth - 3, sumY, { align: 'right' });

  sumY += 4.5;
  doc.text('CGST (9%):', summaryBoxX + 3, sumY);
  doc.text(`₹${invoice.cgstTotal.toFixed(2)}`, summaryBoxX + summaryBoxWidth - 3, sumY, { align: 'right' });

  sumY += 4.5;
  doc.text('SGST (9%):', summaryBoxX + 3, sumY);
  doc.text(`₹${invoice.sgstTotal.toFixed(2)}`, summaryBoxX + summaryBoxWidth - 3, sumY, { align: 'right' });

  sumY += 4.5;
  doc.text('Total 18% GST:', summaryBoxX + 3, sumY);
  doc.text(`₹${invoice.gstTotal.toFixed(2)}`, summaryBoxX + summaryBoxWidth - 3, sumY, { align: 'right' });

  if (invoice.discountAmount > 0) {
    sumY += 4.5;
    doc.setTextColor(200, 50, 50);
    doc.text('Discount Applied:', summaryBoxX + 3, sumY);
    doc.text(`-₹${invoice.discountAmount.toFixed(2)}`, summaryBoxX + summaryBoxWidth - 3, sumY, { align: 'right' });
    doc.setTextColor(subtleGray[0], subtleGray[1], subtleGray[2]);
  }

  sumY += 4.5;
  doc.text('Delivery Charges:', summaryBoxX + 3, sumY);
  doc.text(invoice.deliveryCharge > 0 ? `₹${invoice.deliveryCharge.toFixed(2)}` : 'FREE', summaryBoxX + summaryBoxWidth - 3, sumY, { align: 'right' });

  // Grand Total Highlight
  sumY += 6;
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(summaryBoxX, sumY - 4, summaryBoxWidth, 8, 'F');
  doc.setTextColor(245, 200, 100);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('GRAND TOTAL (INCL. GST):', summaryBoxX + 3, sumY + 1.5);
  doc.text(`₹${invoice.grandTotal.toFixed(2)}`, summaryBoxX + summaryBoxWidth - 3, sumY + 1.5, { align: 'right' });

  // Left Side Info (Amount in Words & Payment Instructions)
  const leftInfoX = 14;
  let lY = finalY + 8;

  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('Amount in Words:', leftInfoX, lY);
  lY += 4;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(subtleGray[0], subtleGray[1], subtleGray[2]);
  doc.text(numberToWordsINR(invoice.grandTotal), leftInfoX, lY, { maxWidth: pageWidth - summaryBoxWidth - 28 });

  lY += 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text('Bank & UPI Payment Details:', leftInfoX, lY);
  lY += 4;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(subtleGray[0], subtleGray[1], subtleGray[2]);
  doc.text(`UPI ID: ${settings.upiId} (${settings.upiName})`, leftInfoX, lY);
  lY += 4;
  doc.text(`Payment Status: ${invoice.paymentStatus.toUpperCase()} via ${invoice.paymentMethod.toUpperCase()}`, leftInfoX, lY);

  // Footer Disclaimers & Signatures
  const footerY = pageHeight - 28;

  doc.setDrawColor(210, 190, 160);
  doc.line(10, footerY - 2, pageWidth - 10, footerY - 2);

  doc.setFontSize(6.8);
  doc.setTextColor(subtleGray[0], subtleGray[1], subtleGray[2]);
  doc.setFont('helvetica', 'italic');
  doc.text(settings.disclaimer || 'Al Jabbar Fragrances are independently crafted inspired interpretations and are not the original products of the referenced brands.', pageWidth / 2, footerY + 2, { align: 'center', maxWidth: pageWidth - 30 });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text('Thank you for your business! For inquiries & re-orders, WhatsApp: ' + settings.phone, pageWidth / 2, footerY + 9, { align: 'center' });

  // Signature Block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text(`For ${settings.storeName || 'AL JABBAR FRAGRANCES'}`, pageWidth - 15, footerY + 15, { align: 'right' });
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6.5);
  doc.setTextColor(subtleGray[0], subtleGray[1], subtleGray[2]);
  doc.text('Authorized Signatory', pageWidth - 15, footerY + 19, { align: 'right' });

  return doc;
}

export function generateInvoicePDF(invoice: Invoice, settings: StoreSettings): void {
  try {
    const doc = createInvoicePDFDoc(invoice, settings);
    const filename = `Invoice_${invoice.invoiceNumber}_${(invoice.customerName || 'Customer').replace(/[^a-zA-Z0-9]/gi, '_')}.pdf`;
    
    // Direct blob download fallback to ensure browser & iframe compatibility
    const blob = doc.output('blob');
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  } catch (err) {
    console.error('Error generating PDF invoice:', err);
    alert('PDF download error. Please try viewing the invoice preview or printing directly.');
  }
}

export function getInvoicePDFBlob(invoice: Invoice, settings: StoreSettings): Blob {
  const doc = createInvoicePDFDoc(invoice, settings);
  return doc.output('blob');
}

export function getInvoicePDFDataUri(invoice: Invoice, settings: StoreSettings): string {
  const doc = createInvoicePDFDoc(invoice, settings);
  return doc.output('datauristring');
}

export function openInvoicePDFInNewTab(invoice: Invoice, settings: StoreSettings): void {
  try {
    const doc = createInvoicePDFDoc(invoice, settings);
    const blob = doc.output('blob');
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  } catch (err) {
    console.error('Failed to open PDF in new tab:', err);
  }
}

export function generateMonthlyReportPDF(
  monthYear: string,
  invoices: Invoice[],
  settings: StoreSettings
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const primaryColor = [26, 26, 26];
  const accentGold = [180, 130, 45];

  // Header Banner
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(10, 10, pageWidth - 20, 24, 'F');

  doc.setTextColor(235, 185, 95);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(settings.storeName || 'AL JABBAR FRAGRANCES', pageWidth / 2, 18, { align: 'center' });

  doc.setTextColor(220, 220, 220);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`MONTHLY SALES & TAX REPORT — ${monthYear.toUpperCase()}`, pageWidth / 2, 26, { align: 'center' });

  // Compute Metrics
  let totalRevenue = 0;
  let totalTaxable = 0;
  let totalGst = 0;
  let totalDelivery = 0;
  let totalOrders = invoices.length;
  const customerSet = new Set<string>();

  const fragranceSalesMap: Record<string, number> = {};

  for (const inv of invoices) {
    totalRevenue += inv.grandTotal;
    totalTaxable += inv.subtotalTaxable;
    totalGst += inv.gstTotal;
    totalDelivery += inv.deliveryCharge;
    if (inv.customerPhone) customerSet.add(inv.customerPhone);

    for (const item of inv.items) {
      if (item.comboDetails) {
        for (const b of item.comboDetails.bottles) {
          fragranceSalesMap[b.fragranceName] = (fragranceSalesMap[b.fragranceName] || 0) + item.quantity;
        }
      } else {
        fragranceSalesMap[item.fragranceName] = (fragranceSalesMap[item.fragranceName] || 0) + item.quantity;
      }
    }
  }

  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  // KPI Summary Cards
  let y = 40;
  doc.setFillColor(245, 245, 245);
  doc.rect(10, y, pageWidth - 20, 22, 'F');
  doc.setDrawColor(210, 190, 160);
  doc.rect(10, y, pageWidth - 20, 22, 'S');

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(accentGold[0], accentGold[1], accentGold[2]);

  doc.text('TOTAL REVENUE', 15, y + 6);
  doc.text('TOTAL ORDERS', 60, y + 6);
  doc.text('AVG ORDER VALUE', 105, y + 6);
  doc.text('TOTAL 18% GST', 150, y + 6);

  doc.setFontSize(11);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text(formatCurrency(totalRevenue), 15, y + 15);
  doc.text(totalOrders.toString(), 60, y + 15);
  doc.text(formatCurrency(avgOrderValue), 105, y + 15);
  doc.text(formatCurrency(totalGst), 150, y + 15);

  y += 28;

  // Transactions Table
  const tableRows = invoices.map(inv => [
    inv.date,
    `#${inv.invoiceNumber}`,
    inv.customerName || 'Walk-in',
    inv.customerPhone || '-',
    inv.items.length.toString(),
    inv.paymentMethod.toUpperCase(),
    `₹${inv.subtotalTaxable.toFixed(2)}`,
    `₹${inv.gstTotal.toFixed(2)}`,
    `₹${inv.grandTotal.toFixed(2)}`,
  ]);

  autoTable(doc, {
    startY: y,
    margin: { left: 10, right: 10 },
    head: [[
      'Date',
      'Invoice #',
      'Customer',
      'Phone',
      'Items',
      'Payment',
      'Taxable (₹)',
      'GST 18% (₹)',
      'Grand Total (₹)'
    ]],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [35, 35, 35],
      textColor: [240, 240, 240],
      fontSize: 7.5,
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 18 },
      1: { halign: 'center', cellWidth: 22 },
      2: { halign: 'left' },
      3: { halign: 'center', cellWidth: 24 },
      4: { halign: 'center', cellWidth: 12 },
      5: { halign: 'center', cellWidth: 18 },
      6: { halign: 'right', cellWidth: 20 },
      7: { halign: 'right', cellWidth: 20 },
      8: { halign: 'right', cellWidth: 24, fontStyle: 'bold' },
    },
    styles: {
      fontSize: 7,
      cellPadding: 2,
    },
  });

  const filename = `Monthly_Report_${monthYear.replace(/\s+/g, '_')}.pdf`;
  doc.save(filename);
}
