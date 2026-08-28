import html2canvas from 'html2canvas';
import { Invoice, StoreSettings } from '../types';
import { formatWhatsAppMessage } from './whatsappHelper';

/**
 * Capture an HTML invoice receipt element to a high-resolution Canvas / Blob
 */
export async function captureInvoiceToBlob(element: HTMLElement): Promise<Blob | null> {
  try {
    const canvas = await html2canvas(element, {
      scale: 2, // 2x crisp resolution
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: element.scrollWidth,
      windowHeight: element.scrollHeight,
    });

    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        resolve(blob);
      }, 'image/png', 0.95);
    });
  } catch (err) {
    console.error('Failed to capture invoice to canvas/blob:', err);
    return null;
  }
}

/**
 * Download the captured invoice as PNG image file with mobile fallback
 */
export async function downloadInvoiceImage(element: HTMLElement, invoiceNumber: string, customerName: string): Promise<boolean> {
  try {
    const blob = await captureInvoiceToBlob(element);
    if (!blob) throw new Error('Could not create image blob');

    const cleanCust = (customerName || 'Customer').replace(/[^a-zA-Z0-9]/g, '_');
    const filename = `Invoice_${invoiceNumber}_${cleanCust}.png`;

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.setAttribute('target', '_self');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return true;
  } catch (err) {
    console.error('Error downloading invoice image:', err);
    return false;
  }
}

/**
 * Copy invoice image directly to system clipboard so user can paste (Ctrl+V) directly into WhatsApp chat
 */
export async function copyInvoiceImageToClipboard(element: HTMLElement): Promise<boolean> {
  try {
    const blob = await captureInvoiceToBlob(element);
    if (!blob) throw new Error('Could not create image blob');

    if (navigator.clipboard && window.ClipboardItem) {
      const item = new ClipboardItem({ 'image/png': blob });
      await navigator.clipboard.write([item]);
      return true;
    } else {
      throw new Error('ClipboardItem API not supported in this browser');
    }
  } catch (err) {
    console.warn('Clipboard write image failed or unsupported:', err);
    return false;
  }
}

/**
 * Share via WhatsApp with Image support:
 * 1. Checks if mobile browser can share file directly via Web Share API
 * 2. On desktop/other browsers: copies receipt image to clipboard & opens WhatsApp with pre-filled order text
 * 3. Mobile universal link fallback (whatsapp:// or https://wa.me)
 */
export async function shareInvoiceWithWhatsAppAndImage(
  invoice: Invoice,
  settings: StoreSettings,
  element?: HTMLElement | null
): Promise<{ success: boolean; method: 'web_share' | 'clipboard_and_link' | 'link_only'; message: string }> {
  let cleanPhone = (invoice.customerPhone || '').replace(/\D/g, '');
  if (cleanPhone.length === 10) {
    cleanPhone = '91' + cleanPhone;
  }

  const invoiceText = formatWhatsAppMessage(invoice, settings);
  const encodedText = encodeURIComponent(invoiceText);
  const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  const whatsappUrl = cleanPhone 
    ? `https://wa.me/${cleanPhone}?text=${encodedText}`
    : `https://api.whatsapp.com/send?text=${encodedText}`;

  // 1. Mobile & Web Share API with image file
  if (element && navigator.share) {
    try {
      const blob = await captureInvoiceToBlob(element);
      if (blob) {
        const cleanCust = (invoice.customerName || 'Customer').replace(/[^a-zA-Z0-9]/g, '_');
        const file = new File([blob], `Invoice_${invoice.invoiceNumber}_${cleanCust}.png`, { type: 'image/png' });

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `Invoice #${invoice.invoiceNumber} - Al Jabbar Fragrances`,
            text: invoiceText,
            files: [file],
          });
          return {
            success: true,
            method: 'web_share',
            message: 'Invoice image and message shared to WhatsApp!',
          };
        }
      }
    } catch (shareErr: any) {
      if (shareErr.name !== 'AbortError') {
        console.warn('Native share failed or dismissed:', shareErr);
      }
    }
  }

  // 2. Desktop fallback: Copy image to clipboard so user can easily paste into WhatsApp Web chat
  let copiedToClipboard = false;
  if (element && !isMobile) {
    copiedToClipboard = await copyInvoiceImageToClipboard(element);
  }

  // 3. Open WhatsApp link safely across mobile / desktop
  if (isMobile) {
    window.location.href = whatsappUrl;
  } else {
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  }

  if (copiedToClipboard) {
    return {
      success: true,
      method: 'clipboard_and_link',
      message: 'Invoice image copied to clipboard & WhatsApp opened! Press Ctrl+V (Paste) in WhatsApp to send image.',
    };
  }

  return {
    success: true,
    method: 'link_only',
    message: 'WhatsApp opened with order details & tax breakdown.',
  };
}
