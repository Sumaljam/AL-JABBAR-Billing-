import { OrderItem, DeliveryType } from '../types';

export const GST_RATE = 18; // 18% Total GST (9% CGST + 9% SGST)
export const CGST_RATE = 9;
export const SGST_RATE = 9;

export function roundToTwo(num: number): number {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(amount).replace('INR', '₹').trim();
}

export function calculateItemTax(unitPriceInclusive: number, quantity: number) {
  const totalInclusive = roundToTwo(unitPriceInclusive * quantity);
  // Taxable = Total / 1.18
  const taxableAmount = roundToTwo(totalInclusive / (1 + GST_RATE / 100));
  const gstTotal = roundToTwo(totalInclusive - taxableAmount);
  const cgstAmount = roundToTwo(gstTotal / 2);
  const sgstAmount = roundToTwo(gstTotal - cgstAmount); // Exact remainder to avoid rounding mismatch

  return {
    totalAmount: totalInclusive,
    taxableAmount,
    cgstAmount,
    sgstAmount,
    gstTotal,
  };
}

export interface InvoiceCalculations {
  subtotalTaxable: number;
  cgstTotal: number;
  sgstTotal: number;
  gstTotal: number;
  subtotalWithTax: number;
  discountAmount: number;
  deliveryCharge: number;
  grandTotal: number;
}

export function calculateInvoiceTotals(
  items: OrderItem[],
  discountType: 'flat' | 'percentage',
  discountValue: number,
  deliveryCharge: number
): InvoiceCalculations {
  let subtotalTaxable = 0;
  let cgstTotal = 0;
  let sgstTotal = 0;
  let subtotalWithTax = 0;

  for (const item of items) {
    subtotalTaxable += item.taxableAmount;
    cgstTotal += item.cgstAmount;
    sgstTotal += item.sgstAmount;
    subtotalWithTax += item.totalAmount;
  }

  subtotalTaxable = roundToTwo(subtotalTaxable);
  cgstTotal = roundToTwo(cgstTotal);
  sgstTotal = roundToTwo(sgstTotal);
  const gstTotal = roundToTwo(cgstTotal + sgstTotal);
  subtotalWithTax = roundToTwo(subtotalWithTax);

  let discountAmount = 0;
  if (discountType === 'percentage') {
    const rate = Math.min(100, Math.max(0, discountValue));
    discountAmount = roundToTwo((subtotalWithTax * rate) / 100);
  } else {
    discountAmount = roundToTwo(Math.min(subtotalWithTax, Math.max(0, discountValue)));
  }

  const grandTotal = Math.max(0, roundToTwo(subtotalWithTax - discountAmount + deliveryCharge));

  return {
    subtotalTaxable,
    cgstTotal,
    sgstTotal,
    gstTotal,
    subtotalWithTax,
    discountAmount,
    deliveryCharge,
    grandTotal,
  };
}

export function numberToWordsINR(amount: number): string {
  const a = [
    '', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ',
    'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function inWords(num: number): string {
    if ((num = num.toString() as any).length > 9) return 'overflow';
    const n: any = ('000000000' + num).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
    if (!n) return '';
    let str = '';
    str += n[1] != 0 ? (a[Number(n[1])] || b[n[1][0]] + ' ' + a[n[1][1]]) + 'Crore ' : '';
    str += n[2] != 0 ? (a[Number(n[2])] || b[n[2][0]] + ' ' + a[n[2][1]]) + 'Lakh ' : '';
    str += n[3] != 0 ? (a[Number(n[3])] || b[n[3][0]] + ' ' + a[n[3][1]]) + 'Thousand ' : '';
    str += n[4] != 0 ? (a[Number(n[4])] || b[n[4][0]] + ' ' + a[n[4][1]]) + 'Hundred ' : '';
    str += n[5] != 0 ? ((str != '') ? 'and ' : '') + (a[Number(n[5])] || b[n[5][0]] + ' ' + a[n[5][1]]) : '';
    return str.trim();
  }

  const wholePart = Math.floor(amount);
  const decimalPart = Math.round((amount - wholePart) * 100);

  let result = 'Rupees ' + (wholePart === 0 ? 'Zero ' : inWords(wholePart));
  if (decimalPart > 0) {
    result += ' and ' + inWords(decimalPart) + 'Paise';
  }
  return result + ' Only';
}
