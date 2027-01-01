import { useState } from 'react';
import { money } from '@/lib/format';
import type { PendingSession } from '@/lib/types';
import { Button, Field, Sheet, Text } from './ui';

/** Edit charge: the play charge only; accessories stay. */
export function EditChargeSheet({ session, onClose, onSave, saving, error }: {
  session: PendingSession | null;
  onClose: () => void;
  onSave: (amount: number) => void;
  saving: boolean;
  error?: string;
}) {
  // Mounted per session (keyed by the parent), so this starts from that session's charge.
  const [text, setText] = useState(session ? String(session.play_amount) : '');
  const n = Number(text);
  const valid = text.trim() !== '' && /^\d+(\.\d{1,2})?$/.test(text.trim()) && n <= 1000000;

  return (
    <Sheet
      visible={!!session}
      onClose={onClose}
      title={`Edit charge · ${session?.station ?? ''}`}
      footer={<Button title="Save" loading={saving} disabled={!valid} onPress={() => onSave(n)} />}
    >
      <Field label="Play charge (₹)" value={text} onChangeText={(t) => setText(t.replace(/[^\d.]/g, ''))} keyboardType="decimal-pad" error={error ?? (text && !valid ? 'Enter an amount like 250 or 249.50.' : undefined)} autoFocus />
      {session && (
        <Text variant="muted">
          Worked out from the Rate Card: {session.players}P, {session.intervals} × {session.interval_min} min.
          {session.accessories_amount ? ` Accessories (${money(session.accessories_amount)}) stay as they are.` : ''}
        </Text>
      )}
    </Sheet>
  );
}
