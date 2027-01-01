import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { colors, radius } from '@/lib/theme';
import { Button, Text } from './ui';

type Request = {
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  resolve: (ok: boolean) => void;
};

/**
 * Hosts, innermost last. The root layout has one; every open sheet adds its own, drawn inside the sheet,
 * so the dialog always shows on top of whatever is open.
 */
const hosts: ((r: Request) => void)[] = [];

/** Ask before doing something. Destructive ones get a red confirm button. Resolves true on confirm. */
export function confirm(opts: Omit<Request, 'resolve'>): Promise<boolean> {
  return new Promise((resolve) => {
    const show = hosts[hosts.length - 1];
    if (!show) return resolve(false);
    show({ ...opts, resolve });
  });
}

/** `inline`: drawn as an overlay inside a sheet instead of as its own modal. */
export function ConfirmHost({ inline }: { inline?: boolean }) {
  const [req, setReq] = useState<Request | null>(null);
  useEffect(() => {
    hosts.push(setReq);
    return () => {
      const i = hosts.lastIndexOf(setReq);
      if (i >= 0) hosts.splice(i, 1);
    };
  }, []);

  // A sheet closed (e.g. Android back) while asking: treat it as Cancel.
  const pending = useRef<Request | null>(null);
  useEffect(() => {
    pending.current = req;
  }, [req]);
  useEffect(() => () => pending.current?.resolve(false), []);

  const answer = (ok: boolean) => {
    req?.resolve(ok);
    setReq(null);
  };

  const box = (
    <Pressable style={s.backdrop} onPress={() => answer(false)}>
      <Pressable style={s.box} onPress={() => {}}>
        <Text variant="heading">{req?.title}</Text>
        <Text variant="muted">{req?.message}</Text>
        <View style={s.buttons}>
          <Button title="Cancel" kind="secondary" onPress={() => answer(false)} style={{ flex: 1 }} />
          <Button title={req?.confirmLabel ?? 'OK'} kind={req?.destructive ? 'danger' : 'primary'} onPress={() => answer(true)} style={{ flex: 1 }} />
        </View>
      </Pressable>
    </Pressable>
  );

  if (inline) return req ? <View style={StyleSheet.absoluteFill}>{box}</View> : null;

  return (
    <Modal visible={!!req} transparent animationType="fade" onRequestClose={() => answer(false)} statusBarTranslucent>
      {box}
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'center', padding: 24 },
  box: { backgroundColor: colors.bg2, borderRadius: radius.card, borderWidth: 1, borderColor: colors.line, padding: 20, gap: 12, maxWidth: 440, width: '100%', alignSelf: 'center' },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 8 },
});
