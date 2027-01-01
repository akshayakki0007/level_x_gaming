/** Shapes the Laravel API sends (admin app spec, Sections 6–8). Field names are the API's. */

export type User = { id: number; name: string; email: string };

export type AccessoryBilling = 'fixed' | 'per_interval';

export type Accessory = { id: number; name: string; billing: AccessoryBilling; price: number };
export type SessionAccessory = Accessory & { qty: number };

export type StationType = {
  id: number;
  name: string;
  slug: string;
  billing_interval_min: number;
  max_players: number;
  rates: { players: number; price: number }[];
  is_happy_hour: boolean;
  accessories: Accessory[];
  games: string[];
};

export type LiveSession = {
  id: number;
  status: 'running' | 'paused';
  players: number;
  interval_min: number;
  rate: number | null;
  is_happy_hour: boolean;
  customer_id: number | null;
  customer_name: string | null;
  customer_phone: string | null;
  note: string | null;
  game_name: string | null;
  accessories: SessionAccessory[];
  started_at: string;
  paused_at: string | null;
  paused_seconds: number;
  stop_after_min: number | null;
  ended_at: string | null;
  amount: number | null;
};

export type Station = { id: number; name: string; type: StationType; session: LiveSession | null };

export type StationsResponse = { now: string; stations: Station[] };
export type StationResponse = { now: string; station: Station };

export type PendingSession = {
  id: number;
  station: string;
  type_name: string | null;
  game_name: string | null;
  players: number;
  interval_min: number;
  intervals: number;
  rate: number | null;
  started_at: string;
  ended_at: string | null;
  played_seconds: number;
  accessories: SessionAccessory[];
  play_amount: number;
  accessories_amount: number;
  amount: number;
  customer_id: number | null;
  customer_name: string | null;
  customer_phone: string | null;
};

export type BillingResponse = { sessions: PendingSession[]; revenue_today: number };

export type WinbackOffer = {
  id: number;
  bonus_credits: number;
  days_away: number;
  sent_at: string;
  expires_at: string;
  returned_at: string | null;
  invoice_number: string | null;
  status: 'sent' | 'returned' | 'expired';
};

export type Customer = {
  id: number;
  name: string;
  phone: string;
  credit_limit: number | null;
  created_at: string;
  visits: number;
  credits: number;
  played_seconds: number;
  spent: number;
  winback_offer: WinbackOffer | null;
};

export type CreditRules = { per_visit: number; redeem_at: number; rupees: number };

export type CustomersResponse = {
  customers: Customer[];
  stats: { total: number; new_this_month: number };
  default_credit: number;
  credit_rules: CreditRules;
};

export type InvoiceLine = { label: string; amount: number };
export type InvoiceItem = {
  session_id?: number;
  station: string;
  type_name: string | null;
  game: string | null;
  started_at: string;
  ended_at: string | null;
  played_seconds: number;
  lines: InvoiceLine[];
};

export type PaymentMode = 'cash' | 'upi' | 'card';

export type Invoice = {
  id?: number;
  number: string;
  shop_name: string;
  date: string;
  time: string;
  customer_name: string | null;
  customer_phone: string | null;
  items: InvoiceItem[];
  gaming_total: number;
  accessories_total: number;
  subtotal: number;
  adjustment_type: 'flat' | 'percent';
  adjustment_value: number;
  adjust_accessories: boolean;
  adjustment: number;
  credits_redeemed: number;
  credit_discount: number;
  credits_earned: number;
  credits_balance: number | null;
  total: number;
  payment_mode: PaymentMode | null;
  paid: boolean;
};

export type Adjustment = { type: 'flat' | 'percent'; value: number; accessories: boolean };

export type InvoiceBody = {
  session_ids: number[];
  adjustment: Adjustment;
  redeem_credits: boolean;
  customer_name: string | null;
  customer_phone: string | null;
  payment_mode?: PaymentMode;
};
