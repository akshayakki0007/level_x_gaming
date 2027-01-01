import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Linking } from 'react-native';
import { invoiceHtml, invoiceText, whatsappUrl } from './invoiceFormat';
import type { Invoice } from './types';

export * from './invoiceFormat';

export async function sendInvoiceWhatsApp(inv: Invoice) {
  await Linking.openURL(whatsappUrl(inv.customer_phone, invoiceText(inv)));
}

/** Render the receipt to INV-….pdf and open the share sheet (staff pick WhatsApp there to send the file). */
export async function shareInvoicePdf(inv: Invoice) {
  const { uri } = await Print.printToFileAsync({ html: invoiceHtml(inv), width: 420, height: 842 });
  const src = new File(uri);
  const dest = new File(Paths.cache, `${inv.number}.pdf`);
  if (dest.exists) dest.delete();
  src.copy(dest);
  src.delete();
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(dest.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: inv.number });
}

export async function printInvoice(inv: Invoice) {
  await Print.printAsync({ html: invoiceHtml(inv) });
}
