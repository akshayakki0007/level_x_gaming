import { duration, money, paymentLabel, shopTime } from './format';
import type { Invoice } from './types';

/** Same lines as the web admin's invoice (models/admin/billing.js), so both read alike. */

const signed = (n: number) => (n > 0 ? `+${money(n)}` : money(n));

export function adjustmentLabel(inv: Invoice): string {
  if (inv.adjustment_type === 'percent') return `Discount (${inv.adjustment_value}%)`;
  return inv.adjustment < 0 ? 'Discount' : 'Adjustment';
}

/** Discount and redeemed-credit lines under the items. */
export function reductionLines(inv: Invoice): { label: string; amount: number }[] {
  return [
    ...(inv.adjustment ? [{ label: adjustmentLabel(inv), amount: inv.adjustment }] : []),
    ...(inv.credit_discount ? [{ label: `Credits redeemed (${inv.credits_redeemed})`, amount: -inv.credit_discount }] : []),
  ];
}

/** Credits under the total; none for walk-ins. */
export function creditLines(inv: Invoice): { label: string; value: string }[] {
  if (!(inv.credits_earned || inv.credits_redeemed || inv.credits_balance)) return [];
  return [
    ...(inv.credits_earned ? [{ label: 'Credits earned', value: `+${inv.credits_earned}` }] : []),
    { label: 'Credit balance', value: String(inv.credits_balance ?? 0) },
  ];
}

export function billedTo(inv: Invoice): string {
  return [inv.customer_name, inv.customer_phone && `(${inv.customer_phone})`].filter(Boolean).join(' ');
}

export function timeRange(start: string, end: string | null): string {
  return `${shopTime(start)} – ${end ? shopTime(end) : '…'}`;
}

export function signedMoney(n: number): string {
  return signed(n);
}

/** Plain text for WhatsApp. No emoji: wa.me links break them. */
export function invoiceText(inv: Invoice): string {
  const out = [`*${inv.shop_name}*`, `Invoice ${inv.number} · ${inv.date} ${inv.time}`];
  if (billedTo(inv)) out.push(`Billed to ${billedTo(inv)}`);
  out.push('');
  for (const it of inv.items) {
    const meta = [it.type_name, it.game, timeRange(it.started_at, it.ended_at), `${duration(it.played_seconds)} played`].filter(Boolean).join(' · ');
    out.push(`*${it.station}*`, meta);
    for (const l of it.lines) out.push(`  ${l.label}: ${money(l.amount)}`);
  }
  const red = reductionLines(inv);
  if (red.length) out.push('', ...red.map((l) => `${l.label}: ${signed(l.amount)}`));
  out.push('', `*Total: ${money(inv.total)}*`);
  if (inv.paid) out.push(`Paid by ${paymentLabel(inv.payment_mode)}. Thank you!`);
  const credits = creditLines(inv);
  if (credits.length) out.push('', ...credits.map((l) => `${l.label}: ${l.value}`));
  return out.join('\n');
}

export function whatsappUrl(phone: string | null, text: string): string {
  return `https://wa.me/${phone ? `91${phone}` : ''}?text=${encodeURIComponent(text)}`;
}

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);

/** Receipt as HTML, for PDF and printing. */
export function invoiceHtml(inv: Invoice): string {
  const row = (a: string, b: string, cls = '') => `<div class="row ${cls}"><span>${esc(a)}</span><span>${esc(b)}</span></div>`;
  const items = inv.items
    .map((it) => `<div class="it"><b>${esc(it.station)}</b>
      <small>${esc([it.type_name, it.game, timeRange(it.started_at, it.ended_at), `${duration(it.played_seconds)} played`].filter(Boolean).join(' · '))}</small>
      ${it.lines.map((l) => row(l.label, money(l.amount))).join('')}</div>`)
    .join('');
  const red = reductionLines(inv).map((l) => row(l.label, signed(l.amount))).join('');
  const credits = creditLines(inv).map((l) => row(l.label, l.value)).join('');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(inv.number)}</title><style>
  body{font:13px/1.45 -apple-system,Roboto,system-ui,sans-serif;color:#111;margin:0;padding:20px}main{max-width:380px;margin:auto}
  h1{font-size:18px;margin:0}.tag{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#555}
  .meta{display:flex;justify-content:space-between;margin:10px 0;font-size:12px}hr{border:0;border-top:1px dashed #999;margin:12px 0}
  .it{margin-bottom:10px}.it small{display:block;color:#666;font-size:11px}.row{display:flex;justify-content:space-between;gap:12px}
  .total{font-size:18px;font-weight:700}.paid{margin-top:8px;font-size:12px;color:#444}
  </style></head><body><main>
  <h1>${esc(inv.shop_name)}</h1><div class="tag">Invoice</div>
  <div class="meta"><div><b>${esc(inv.number)}</b>${billedTo(inv) ? `<br>Billed to ${esc(billedTo(inv))}` : ''}</div><div style="text-align:right">${esc(inv.date)}<br>${esc(inv.time)}</div></div>
  <hr>${items}${red ? `<hr>${red}` : ''}<hr>
  ${row('TOTAL', money(inv.total), 'total')}
  ${inv.paid ? `<div class="paid">Paid by ${esc(paymentLabel(inv.payment_mode))}</div>` : ''}
  ${credits ? `<hr>${credits}` : ''}
  </main></body></html>`;
}
