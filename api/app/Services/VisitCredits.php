<?php

namespace App\Services;

/**
 * Loyalty credits: a customer earns credits for each paid visit and can spend them on a later bill.
 * One paid invoice with gaming on it is one visit, however many stations it covers.
 * To change the offer, change these numbers; invoices already paid keep what they earned.
 */
class VisitCredits
{
    /** Credits earned per visit. */
    public const PER_VISIT = 10;

    /** Credits needed before any can be redeemed, and the most used on one bill. */
    public const REDEEM_AT = 100;

    /** What one credit takes off the bill, in ₹. */
    public const RUPEES = 1;

    public static function earned(float $gaming): int
    {
        return $gaming > 0 ? self::PER_VISIT : 0;
    }

    /**
     * Credits used on a bill of $due ₹ and the ₹ they take off: never more than the bill needs.
     * Same rule as models/admin/billing.js.
     *
     * @return array{0: int, 1: float}
     */
    public static function redemption(float $due): array
    {
        $credits = (int) min(self::REDEEM_AT, ceil(round($due / self::RUPEES, 4)));

        return [$credits, round(min($due, $credits * self::RUPEES), 2)];
    }

    /** The offer, for the admin panel. */
    public static function rules(): array
    {
        return ['per_visit' => self::PER_VISIT, 'redeem_at' => self::REDEEM_AT, 'rupees' => self::RUPEES];
    }
}
