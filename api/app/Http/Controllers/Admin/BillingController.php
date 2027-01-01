<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\GameSession;
use App\Models\Invoice;
use App\Models\Resource;
use App\Services\CustomerDirectory;
use App\Services\SessionPricing;
use App\Services\VisitCredits;
use App\Services\Winback;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Dashboard Billing panel: finished sessions waiting to be billed (Continue / Reset / Edit),
 * today's revenue, and invoices — previewed on "Generate Invoice", saved on "Mark as Paid".
 */
class BillingController extends Controller
{
    public const PAYMENT_MODES = ['cash', 'upi', 'card'];

    public function index(): array
    {
        $sessions = GameSession::awaitingBill()->with(['resource:id,name', 'gameType:id,name'])->orderBy('ended_at')->get();

        return [
            'sessions' => $sessions->map(fn (GameSession $s) => $this->presentPending($s))->values(),
            'revenue_today' => round((float) Invoice::where('paid_at', '>=', $this->shopDayStart())->sum('total'), 2),
        ];
    }

    /** The customer is still playing: put the session back on its station. The time it sat finished isn't billed. */
    public function continue(GameSession $session): array
    {
        $this->mustAwaitBill($session);
        DB::transaction(function () use ($session) {
            Resource::whereKey($session->resource_id)->lockForUpdate()->first();
            if (GameSession::active()->where('resource_id', $session->resource_id)->exists()) {
                throw ValidationException::withMessages(['session' => 'Another session is running on this station. Finish it first.']);
            }
            $session->update([
                'status' => 'running',
                'paused_seconds' => $session->paused_seconds + (int) $session->ended_at->diffInSeconds(now(), true),
                'ended_at' => null, 'amount' => null, 'played_seconds' => null, 'stop_after_min' => null,
                'intervals' => null, 'play_amount' => null, 'accessories_amount' => null,
            ]);
            $session->resource()->update(['status' => 'busy']);
        });

        return ['session_id' => $session->id];
    }

    /** Edit: correct the play charge of a finished session (accessories stay as they are). */
    public function update(Request $request, GameSession $session): array
    {
        $this->mustAwaitBill($session);
        $data = $request->validate(['play_amount' => ['required', 'numeric', 'min:0', 'max:1000000']]);
        $play = round((float) $data['play_amount'], 2);
        $acc = (float) ($session->accessories_amount ?? 0);
        $session->update(['play_amount' => $play, 'amount' => round($play + $acc, 2)]);

        return ['session' => $this->presentPending($session->load(['resource:id,name', 'gameType:id,name']))];
    }

    /** Reset: throw a finished session away without billing it. */
    public function destroy(GameSession $session): Response
    {
        $this->mustAwaitBill($session);
        $session->delete();

        return response()->noContent();
    }

    public function preview(Request $request): array
    {
        [$data, $sessions] = $this->validated($request);

        $built = $this->build($data, $sessions, $this->nextNumber(), null);

        return ['invoice' => [...$built, ...$this->creditsAfter($built)]];
    }

    /** Mark as Paid: save the invoice and take its sessions off the Billing panel. */
    public function store(Request $request): JsonResponse
    {
        [$data] = $this->validated($request, paying: true);

        for ($attempt = 1; ; $attempt++) {
            try {
                $invoice = DB::transaction(function () use ($data) {
                    $sessions = GameSession::whereIn('id', $data['session_ids'])->lockForUpdate()->get();
                    $this->mustAllAwaitBill($sessions, $data['session_ids']);
                    $sessions->load(['resource:id,name', 'gameType:id,name']);

                    $built = $this->build($data, $sessions, $this->nextNumber(), $data['payment_mode']);
                    $customer = CustomerDirectory::forPhone($built['customer_phone'], $built['customer_name']);
                    $invoice = Invoice::create([
                        ...collect($built)->only([
                            'number', 'customer_name', 'customer_phone', 'items', 'gaming_total', 'accessories_total', 'subtotal',
                            'adjustment_type', 'adjustment_value', 'adjust_accessories', 'adjustment', 'total',
                            'credits_redeemed', 'credit_discount', 'payment_mode',
                        ])->all(),
                        'visit_credits' => VisitCredits::earned($built['gaming_total']),
                        'customer_id' => $customer?->id,
                        'customer_name' => $built['customer_name'] ?? $customer?->name,
                        'paid_at' => now(),
                    ]);
                    Winback::claim($customer, $invoice); // a win-back offer is used up: its bonus goes on their credits
                    // A number typed only at billing still counts these visits for that customer (Customer Details).
                    GameSession::whereIn('id', $sessions->pluck('id'))->update(
                        ['invoice_id' => $invoice->id, ...($customer ? ['customer_id' => $customer->id] : [])]);

                    return $invoice;
                });
                break;
            } catch (UniqueConstraintViolationException $e) {
                if ($attempt >= 3) {
                    throw $e; // invoice number taken by a save at the same moment
                }
            }
        }

        return response()->json(['invoice' => $invoice->receipt()], 201);
    }

    /** @return array{0: array, 1: Collection} */
    private function validated(Request $request, bool $paying = false): array
    {
        $data = $request->validate([
            'session_ids' => ['required', 'array', 'min:1', 'max:50'],
            'session_ids.*' => ['integer', 'distinct'],
            'adjustment' => ['sometimes', 'array'],
            'adjustment.type' => ['required_with:adjustment', Rule::in(['flat', 'percent'])],
            'adjustment.value' => ['required_with:adjustment', 'numeric', 'min:-1000000', 'max:1000000'],
            'adjustment.accessories' => ['sometimes', 'boolean'],
            'redeem_credits' => ['sometimes', 'boolean'],
            'customer_name' => ['nullable', 'string', 'max:100'],
            'customer_phone' => ['nullable', 'regex:/^\d{10}$/'],
            'payment_mode' => [$paying ? 'required' : 'nullable', Rule::in(self::PAYMENT_MODES)],
        ], [
            'customer_phone.regex' => 'Enter a 10-digit mobile number.',
            'payment_mode.required' => 'Choose a payment mode.',
        ]);
        $pct = (float) ($data['adjustment']['value'] ?? 0);
        if (($data['adjustment']['type'] ?? 'flat') === 'percent' && ($pct < 0 || $pct > 100)) {
            throw ValidationException::withMessages(['adjustment.value' => 'Enter a discount percentage between 0 and 100.']);
        }
        $sessions = GameSession::whereIn('id', $data['session_ids'])->with(['resource:id,name', 'gameType:id,name'])->get();
        $this->mustAllAwaitBill($sessions, $data['session_ids']);

        return [$data, $sessions];
    }

    private function mustAllAwaitBill(Collection $sessions, array $ids): void
    {
        $ok = $sessions->filter(fn (GameSession $s) => $s->status === 'done' && $s->invoice_id === null);
        if ($ok->count() !== count($ids)) {
            throw ValidationException::withMessages(['session_ids' => 'Some sessions were already billed or changed. Refresh the Billing panel.']);
        }
    }

    private function mustAwaitBill(GameSession $session): void
    {
        if ($session->status !== 'done' || $session->invoice_id !== null) {
            throw ValidationException::withMessages(['session' => 'This session is not waiting to be billed.']);
        }
    }

    /** Everything printed on the invoice, from the sessions and the discount. */
    private function build(array $data, Collection $sessions, string $number, ?string $mode): array
    {
        $sessions = $sessions->sortBy('ended_at')->values();
        $items = $sessions->map(fn (GameSession $s) => $this->invoiceItem($s))->all();
        $gaming = round(array_sum(array_column($items, 'play_amount')), 2);
        $acc = round(array_sum(array_column($items, 'accessories_amount')), 2);
        $adj = $data['adjustment'] ?? ['type' => 'flat', 'value' => 0];
        $type = $adj['type'];
        $value = round((float) $adj['value'], 2);
        $onAcc = (bool) ($adj['accessories'] ?? true);
        $adjustment = SessionPricing::adjustment($gaming, $acc, $type, $value, $onAcc);

        // Customer: what was typed, else the first session's.
        $named = $sessions->first(fn ($s) => $s->customer_phone || $s->customer_name);
        $phone = $data['customer_phone'] ?? $named?->customer_phone;
        $name = trim((string) ($data['customer_name'] ?? '')) ?: $named?->customer_name;
        $now = now()->setTimezone(config('app.shop_timezone'));

        $due = round(max(0, $gaming + $acc + $adjustment), 2);
        [$credits, $creditDiscount] = ($data['redeem_credits'] ?? false) ? $this->redeem($phone, $due) : [0, 0.0];

        return [
            'number' => $number,
            'shop_name' => config('app.shop_name'),
            'date' => $now->format('d/m/Y'),
            'time' => $now->format('H:i'),
            'customer_name' => $name ?: null,
            'customer_phone' => $phone ?: null,
            'items' => $items,
            'gaming_total' => $gaming,
            'accessories_total' => $acc,
            'subtotal' => round($gaming + $acc, 2),
            'adjustment_type' => $type,
            'adjustment_value' => $value,
            'adjust_accessories' => $onAcc,
            'adjustment' => $adjustment,
            'credits_redeemed' => $credits,
            'credit_discount' => $creditDiscount,
            'total' => round($due - $creditDiscount, 2),
            'payment_mode' => $mode,
            'paid' => false,
        ];
    }

    /** What the draft invoice says about credits: earned and balance once it is paid; none for a walk-in. */
    private function creditsAfter(array $built): array
    {
        $phone = $built['customer_phone'];
        $customer = $phone ? Customer::where('phone', $phone)->withCredits()->first() : null;
        if (! $customer && ! ($phone && $built['customer_name'])) { // not saved as a customer when paid
            return ['credits_earned' => 0, 'credits_balance' => null];
        }
        $earned = VisitCredits::earned($built['gaming_total']);

        return ['credits_earned' => $earned, 'credits_balance' => ($customer?->credits() ?? 0) + $earned - $built['credits_redeemed']];
    }

    /**
     * Credits the customer with this phone uses on a bill of $due ₹, and the ₹ they take off.
     * Their row is locked while paying, so two bills paid at once can't spend the same credits.
     *
     * @return array{0: int, 1: float}
     */
    private function redeem(?string $phone, float $due): array
    {
        $id = $phone ? Customer::where('phone', $phone)->lockForUpdate()->value('id') : null;
        $balance = $id ? Customer::whereKey($id)->withCredits()->first()->credits() : 0;
        if ($balance < VisitCredits::REDEEM_AT) {
            throw ValidationException::withMessages([
                'redeem_credits' => 'Credits can be redeemed from '.VisitCredits::REDEEM_AT.". This customer has $balance.",
            ]);
        }

        return VisitCredits::redemption($due);
    }

    private function invoiceItem(GameSession $s): array
    {
        $p = $this->presentPending($s);
        $lines = [[
            'label' => "Base ({$p['players']}P) × {$p['intervals']} unit".($p['intervals'] > 1 ? 's' : '')." ({$p['interval_min']} min)",
            'amount' => $p['play_amount'],
        ]];
        foreach ($p['accessories'] as $a) {
            $units = $a['billing'] === 'per_interval' ? $p['intervals'] : 1;
            $lines[] = [
                'label' => "{$a['name']} × {$a['qty']}".($units > 1 ? " × {$units} units" : ''),
                'amount' => round($a['price'] * $a['qty'] * $units, 2),
            ];
        }

        return [
            'session_id' => $s->id,
            'station' => $p['station'],
            'type_name' => $p['type_name'],
            'game' => $p['game_name'],
            'started_at' => $p['started_at'],
            'ended_at' => $p['ended_at'],
            'played_seconds' => $p['played_seconds'],
            'lines' => $lines,
            'play_amount' => $p['play_amount'],
            'accessories_amount' => $p['accessories_amount'],
        ];
    }

    private function presentPending(GameSession $s): array
    {
        $played = $s->played_seconds ?? $s->playedSeconds();
        $intervals = $s->intervals ?? max(1, (int) ceil($played / max(60, $s->interval_min * 60)));
        $acc = (float) ($s->accessories_amount ?? 0);

        return [
            'id' => $s->id,
            'station' => $s->resource?->name ?? 'Deleted station',
            'type_name' => $s->gameType?->name,
            'game_name' => $s->game_name,
            'players' => $s->players,
            'interval_min' => $s->interval_min,
            'intervals' => $intervals,
            'rate' => $s->rate === null ? null : (float) $s->rate,
            'started_at' => $s->started_at->toIso8601ZuluString(),
            'ended_at' => $s->ended_at?->toIso8601ZuluString(),
            'played_seconds' => $played,
            'accessories' => $s->accessories ?? [],
            'play_amount' => (float) ($s->play_amount ?? ((float) $s->amount - $acc)),
            'accessories_amount' => $acc,
            'amount' => (float) $s->amount,
            'customer_id' => $s->customer_id,
            'customer_name' => $s->customer_name,
            'customer_phone' => $s->customer_phone,
        ];
    }

    /** INV-YYYYMMDD-NNNN, numbered from 1 each shop day. */
    private function nextNumber(): string
    {
        $prefix = 'INV-'.now()->setTimezone(config('app.shop_timezone'))->format('Ymd').'-';
        $last = Invoice::where('number', 'like', $prefix.'%')->orderByDesc('number')->value('number');
        $n = $last ? (int) substr($last, strlen($prefix)) + 1 : 1;

        return $prefix.str_pad((string) $n, 4, '0', STR_PAD_LEFT);
    }

    private function shopDayStart(): Carbon
    {
        return now()->setTimezone(config('app.shop_timezone'))->startOfDay()->utc();
    }
}
