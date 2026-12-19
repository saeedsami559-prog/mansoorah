import { WHATSAPP_NUMBER } from '../config/site';

/**
 * WhatsApp link that avoids wa.me (blocked on some networks).
 * Phones open the app through api.whatsapp.com; computers go straight to WhatsApp Web.
 */
export function whatsappLink(message: string, number: string = WHATSAPP_NUMBER): string {
  const mobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  const host = mobile ? 'https://api.whatsapp.com/send' : 'https://web.whatsapp.com/send';
  const phone = number ? `phone=${number.replace(/\D/g, '')}&` : '';
  return `${host}?${phone}text=${encodeURIComponent(message)}`;
}

export function mailtoLink(to: string, subject: string, body: string): string {
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
