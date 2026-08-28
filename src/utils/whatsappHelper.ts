import { Invoice, StoreSettings } from '../types';
import { formatCurrency } from './taxCalculator';

export function formatWhatsAppMessage(invoice: Invoice, settings: StoreSettings): string {
  const itemsText = invoice.items
    .map((item, idx) => {
      if (item.comboDetails) {
        const bottleList = item.comboDetails.bottles
          .map(b => `    • ${b.slotLabel}: *${b.fragranceName}* (${b.size})`)
          .join('\n');
        return `${idx + 1}. 🎁 *${item.fragranceName}* (Qty: ${item.quantity})\n${bottleList}\n    ↳ Price: *${formatCurrency(item.totalAmount)}*`;
      }
      return `${idx + 1}. 🧴 *${item.fragranceName}* (${item.size.toUpperCase()}) × ${item.quantity} = *${formatCurrency(item.totalAmount)}*`;
    })
    .join('\n\n');

  const deliveryText = invoice.deliveryCharge > 0 
    ? `🚚 *Delivery Charges:* ${formatCurrency(invoice.deliveryCharge)}`
    : `🚚 *Delivery:* FREE 🎁`;

  const discountText = invoice.discountAmount > 0
    ? `🏷️ *Discount Applied:* -${formatCurrency(invoice.discountAmount)}\n`
    : '';

  const paymentStatusBadge = invoice.paymentStatus === 'paid' 
    ? '✅ *PAID* (' + invoice.paymentMethod.toUpperCase() + ')' 
    : invoice.paymentStatus === 'pending'
    ? '⏳ *PAYMENT PENDING*'
    : '⚠️ *PARTIALLY PAID*';

  const upiInfo = invoice.paymentStatus !== 'paid' && settings.upiId
    ? `\n💳 *Pay via UPI:* \`${settings.upiId}\` (${settings.upiName})\n`
    : '';

  const message = 
`🌟 *AL JABBAR FRAGRANCES* 🌟
✨ _Premium Artisan Inspired Perfumes_ ✨

━━━━━━━━━━━━━━━━━━━━━
📄 *TAX INVOICE & ORDER CONFIRMATION*
━━━━━━━━━━━━━━━━━━━━━
*Invoice No:* #${invoice.invoiceNumber}
*Date:* ${invoice.date} ${invoice.time ? `(${invoice.time})` : ''}
*Customer:* ${invoice.customerName}
*Contact:* ${invoice.customerPhone}
${invoice.customerAddress ? `*Delivery Address:* ${invoice.customerAddress}, ${invoice.customerCity || ''}\n` : ''}
📦 *ORDER SUMMARY:*
${itemsText}

━━━━━━━━━━━━━━━━━━━━━
📊 *PRICE & GST BREAKDOWN:*
• Taxable Amount (Excl. Tax): ${formatCurrency(invoice.subtotalTaxable)}
• CGST (9%): ${formatCurrency(invoice.cgstTotal)}
• SGST (9%): ${formatCurrency(invoice.sgstTotal)}
• Total 18% GST: ${formatCurrency(invoice.gstTotal)}
${discountText}• ${deliveryText}
━━━━━━━━━━━━━━━━━━━━━
💰 *GRAND TOTAL (INCL. 18% GST):* *${formatCurrency(invoice.grandTotal)}*
📌 *Status:* ${paymentStatusBadge}
${upiInfo}
🌹 _Choose your fragrance. Choose your size. Build your own collection._

📜 *Note:* _Al Jabbar Fragrances are independently crafted inspired interpretations and are not the original products of the referenced brands._

📞 *Customer Care / WhatsApp:* ${settings.phone}
Thank you for choosing Al Jabbar Fragrances! ✨`;

  return message;
}

export function openWhatsAppShare(invoice: Invoice, settings: StoreSettings): void {
  const message = formatWhatsAppMessage(invoice, settings);
  let cleanPhone = invoice.customerPhone.replace(/\D/g, '');
  
  // Format standard Indian phone number if 10 digits without country code
  if (cleanPhone.length === 10) {
    cleanPhone = '91' + cleanPhone;
  }

  const encodedMessage = encodeURIComponent(message);
  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodedMessage}`;

  // Open in new tab or popup
  window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
}
