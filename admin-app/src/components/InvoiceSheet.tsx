import { useState } from 'react';
import { Alert, View } from 'react-native';
import { errorMessage } from '@/lib/api';
import { printInvoice, sendInvoiceWhatsApp, shareInvoicePdf } from '@/lib/invoice';
import type { Invoice } from '@/lib/types';
import { InvoicePaper } from './InvoicePaper';
import { Button, Sheet } from './ui';

/** A paid invoice with WhatsApp / PDF / Print, and Done. */
export function InvoiceSheet({ invoice, onDone }: { invoice: Invoice | null; onDone: () => void }) {
  const [working, setWorking] = useState<'pdf' | 'print' | null>(null);

  const act = async (kind: 'pdf' | 'print', fn: () => Promise<void>) => {
    setWorking(kind);
    try {
      await fn();
    } catch (e) {
      Alert.alert('Could not finish', errorMessage(e));
    } finally {
      setWorking(null);
    }
  };

  return (
    <Sheet
      visible={!!invoice}
      onClose={onDone}
      full
      title={invoice?.paid ? 'Paid' : 'Invoice'}
      footer={
        invoice && (
          <>
            <Button title="Send on WhatsApp" icon="logo-whatsapp" kind="success"
              onPress={() => sendInvoiceWhatsApp(invoice).catch((e) => Alert.alert('Could not open WhatsApp', errorMessage(e)))} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button title="PDF" icon="document-outline" kind="secondary" style={{ flex: 1 }} loading={working === 'pdf'}
                onPress={() => act('pdf', () => shareInvoicePdf(invoice))} />
              <Button title="Print" icon="print-outline" kind="secondary" style={{ flex: 1 }} loading={working === 'print'}
                onPress={() => act('print', () => printInvoice(invoice))} />
            </View>
            <Button title="Done" onPress={onDone} />
          </>
        )
      }
    >
      {invoice && <InvoicePaper invoice={invoice} />}
    </Sheet>
  );
}
