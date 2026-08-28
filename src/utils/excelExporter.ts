import * as XLSX from 'xlsx';
import { Customer, Fragrance, Invoice } from '../types';

export function exportInvoicesToExcel(invoices: Invoice[], filename = 'Al_Jabbar_Invoices.xlsx'): void {
  const rows = invoices.map(inv => ({
    'Invoice Number': inv.invoiceNumber,
    'Date': inv.date,
    'Time': inv.time,
    'Customer Name': inv.customerName,
    'Customer Phone': inv.customerPhone,
    'Customer Address': inv.customerAddress || '',
    'Customer City': inv.customerCity || '',
    'Total Items': inv.items.reduce((acc, item) => acc + item.quantity, 0),
    'Taxable Amount (₹)': inv.subtotalTaxable,
    'CGST (9%) (₹)': inv.cgstTotal,
    'SGST (9%) (₹)': inv.sgstTotal,
    'Total GST (18%) (₹)': inv.gstTotal,
    'Discount (₹)': inv.discountAmount,
    'Delivery Charge (₹)': inv.deliveryCharge,
    'Grand Total (₹)': inv.grandTotal,
    'Payment Method': inv.paymentMethod.toUpperCase(),
    'Payment Status': inv.paymentStatus.toUpperCase(),
    'Notes': inv.notes || '',
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Invoices');

  // Auto-fit column widths
  const colWidths = Object.keys(rows[0] || {}).map(key => ({ wch: Math.max(key.length + 2, 14) }));
  worksheet['!cols'] = colWidths;

  XLSX.writeFile(workbook, filename);
}

export function exportMonthlyReportToExcel(
  monthYear: string,
  invoices: Invoice[],
  customers: Customer[],
  fragrances: Fragrance[]
): void {
  const workbook = XLSX.utils.book_new();

  // Sheet 1: Summary KPI
  const totalRevenue = invoices.reduce((s, i) => s + i.grandTotal, 0);
  const totalTaxable = invoices.reduce((s, i) => s + i.subtotalTaxable, 0);
  const totalGst = invoices.reduce((s, i) => s + i.gstTotal, 0);
  const totalOrders = invoices.length;
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  const summaryData = [
    { 'Metric': 'Report Period', 'Value': monthYear },
    { 'Metric': 'Total Gross Revenue (₹)', 'Value': totalRevenue },
    { 'Metric': 'Total Taxable Sales (₹)', 'Value': totalTaxable },
    { 'Metric': 'Total 18% GST Collected (₹)', 'Value': totalGst },
    { 'Metric': 'CGST (9%) (₹)', 'Value': totalGst / 2 },
    { 'Metric': 'SGST (9%) (₹)', 'Value': totalGst / 2 },
    { 'Metric': 'Total Invoices Generated', 'Value': totalOrders },
    { 'Metric': 'Average Order Value (₹)', 'Value': Math.round(avgOrderValue) },
    { 'Metric': 'Unique Customers Served', 'Value': new Set(invoices.map(i => i.customerPhone)).size },
  ];

  const summarySheet = XLSX.utils.json_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Executive Summary');

  // Sheet 2: Detailed Transactions
  const invoiceRows = invoices.map(inv => ({
    'Invoice #': inv.invoiceNumber,
    'Date': inv.date,
    'Customer': inv.customerName,
    'Phone': inv.customerPhone,
    'City': inv.customerCity || '',
    'Taxable (₹)': inv.subtotalTaxable,
    'CGST 9% (₹)': inv.cgstTotal,
    'SGST 9% (₹)': inv.sgstTotal,
    'Total GST (₹)': inv.gstTotal,
    'Delivery (₹)': inv.deliveryCharge,
    'Grand Total (₹)': inv.grandTotal,
    'Payment Mode': inv.paymentMethod.toUpperCase(),
    'Status': inv.paymentStatus.toUpperCase(),
  }));
  const txSheet = XLSX.utils.json_to_sheet(invoiceRows);
  XLSX.utils.book_append_sheet(workbook, txSheet, 'Transactions');

  // Sheet 3: Fragrance Volume Sales
  const fragranceSalesMap: Record<string, { totalBottles: number; revenueEst: number }> = {};
  for (const inv of invoices) {
    for (const item of inv.items) {
      if (item.comboDetails) {
        for (const b of item.comboDetails.bottles) {
          if (!fragranceSalesMap[b.fragranceName]) {
            fragranceSalesMap[b.fragranceName] = { totalBottles: 0, revenueEst: 0 };
          }
          fragranceSalesMap[b.fragranceName].totalBottles += item.quantity;
          fragranceSalesMap[b.fragranceName].revenueEst += item.totalAmount / item.comboDetails.bottles.length;
        }
      } else {
        if (!fragranceSalesMap[item.fragranceName]) {
          fragranceSalesMap[item.fragranceName] = { totalBottles: 0, revenueEst: 0 };
        }
        fragranceSalesMap[item.fragranceName].totalBottles += item.quantity;
        fragranceSalesMap[item.fragranceName].revenueEst += item.totalAmount;
      }
    }
  }

  const fragranceRows = Object.entries(fragranceSalesMap)
    .map(([name, stat]) => ({
      'Fragrance Name': name,
      'Units Sold': stat.totalBottles,
      'Estimated Revenue (₹)': Math.round(stat.revenueEst),
    }))
    .sort((a, b) => b['Units Sold'] - a['Units Sold']);

  const fragSheet = XLSX.utils.json_to_sheet(fragranceRows);
  XLSX.utils.book_append_sheet(workbook, fragSheet, 'Product Performance');

  const filename = `Al_Jabbar_Monthly_Report_${monthYear.replace(/\s+/g, '_')}.xlsx`;
  XLSX.writeFile(workbook, filename);
}

export function exportCustomersToExcel(customers: Customer[]): void {
  const rows = customers.map(c => ({
    'Name': c.name,
    'Phone': c.phone,
    'Address': c.address || '',
    'City': c.city || '',
    'Pincode': c.pincode || '',
    'Total Spent (₹)': c.totalSpent,
    'Total Orders': c.totalOrders,
    'Last Order Date': c.lastOrderDate,
    'Notes': c.notes || '',
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Customer Database');
  XLSX.writeFile(workbook, 'Al_Jabbar_Customers.xlsx');
}

export function exportInventoryToExcel(fragrances: Fragrance[]): void {
  const rows = fragrances.map(f => ({
    '#': f.number,
    'Fragrance Name': f.name,
    'Inspiration / Brand': f.originalBrand || '',
    'Category': f.category,
    'Gender': f.gender,
    '20 ML Stock': f.stock['20ml'] || 0,
    '30 ML Stock': f.stock['30ml'] || 0,
    '50 ML Stock': f.stock['50ml'] || 0,
    '100 ML Stock': f.stock['100ml'] || 0,
    'Total Bottles in Stock': (f.stock['20ml'] || 0) + (f.stock['30ml'] || 0) + (f.stock['50ml'] || 0) + (f.stock['100ml'] || 0),
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Inventory Status');
  XLSX.writeFile(workbook, 'Al_Jabbar_Inventory_Stock.xlsx');
}
