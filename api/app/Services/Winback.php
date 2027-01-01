<?php

namespace App\Services;

use App\Models\CreditAdjustment;
use App\Models\Customer;
use App\Models\Invoice;
use App\Models\Setting;
use App\Models\WinbackOffer;

/**
 * Win Back: WhatsApp offers to customers who stopped coming. The settings live in the settings table; the bonus is
 * added to the customer's credits when they pay a bill while an offer is open, and taken back if that bill is deleted.
 */
class Winback
{
    /** Setting key → default. */
    public const DEFAULTS = [
        'winback_after_days' => '14', // away this many days or more = shown on the Win Back page
        'winback_bonus' => '30',      // credits added when they come back
        'winback_valid_days' => '7',  // days the offer lasts
        'winback_message' => "Hi {name}! We haven't seen you at {shop} for {days} days. Come back by {expiry} and get {bonus} bonus credits on your next visit. See you soon!",
    ];

    /** @return array{after_days: int, bonus: int, valid_days: int, message: string} */
    public static function settings(): array
    {
        $v = Setting::whereIn('key', array_keys(self::DEFAULTS))->pluck('value', 'key');
        $get = fn (string $k) => $v[$k] ?? self::DEFAULTS[$k];

        return [
            'after_days' => (int) $get('winback_after_days'),
            'bonus' => (int) $get('winback_bonus'),
            'valid_days' => (int) $get('winback_valid_days'),
            'message' => (string) $get('winback_message'),
        ];
    }

    public static function saveSettings(array $s): void
    {
        Setting::put('winback_after_days', (string) $s['after_days']);
        Setting::put('winback_bonus', (string) $s['bonus']);
        Setting::put('winback_valid_days', (string) $s['valid_days']);
        Setting::put('winback_message', $s['message']);
    }

    /** The offer lasts to the end of the shop day $validDays from today. */
    public static function expiry(int $validDays): \Illuminate\Support\Carbon
    {
        return now()->setTimezone(config('app.shop_timezone'))->addDays($validDays)->endOfDay()->utc();
    }

    /**
     * A bill was paid: if the customer has an open offer, it is used up and its bonus added to their credits.
     * Call inside the invoice's transaction.
     */
    public static function claim(?Customer $customer, Invoice $invoice): ?WinbackOffer
    {
        if (! $customer || (float) $invoice->gaming_total <= 0) {
            return null;
        }
        $offer = WinbackOffer::where('customer_id', $customer->id)->open()->latest('sent_at')->lockForUpdate()->first();
        if (! $offer) {
            return null;
        }
        $credit = CreditAdjustment::create([
            'customer_id' => $customer->id, 'credits' => $offer->bonus_credits, 'note' => "Win-back bonus ({$invoice->number})",
        ]);
        $offer->update(['returned_at' => now(), 'invoice_id' => $invoice->id, 'credit_adjustment_id' => $credit->id]);

        return $offer;
    }

    /** These invoices are being deleted: take back the bonuses they earned, and the offers count as not used. */
    public static function unclaim(array $invoiceIds): void
    {
        $offers = WinbackOffer::whereIn('invoice_id', $invoiceIds)->get();
        CreditAdjustment::whereIn('id', $offers->pluck('credit_adjustment_id')->filter())->delete();
        WinbackOffer::whereIn('id', $offers->pluck('id'))->update(['returned_at' => null, 'invoice_id' => null, 'credit_adjustment_id' => null]);
    }
}
