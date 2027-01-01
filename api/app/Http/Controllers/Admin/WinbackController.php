<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\GameSession;
use App\Models\WinbackOffer;
use App\Services\Winback;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Win Back: customers who haven't visited for a while, the WhatsApp offers sent to them, and whether they came back.
 * The message itself is opened in WhatsApp by the admin panel; the API records the offer so the bonus can be added
 * when they next pay.
 */
class WinbackController extends Controller
{
    /** ?days= away at least this many days (default: the setting). */
    public function index(Request $request): array
    {
        $data = $request->validate(['days' => ['nullable', 'integer', 'min:1', 'max:365']]);
        $settings = Winback::settings();
        $days = (int) ($data['days'] ?? $settings['after_days']);
        $today = now()->setTimezone(config('app.shop_timezone'))->startOfDay();

        $customers = Customer::query()
            ->withCredits()
            ->withCount(['sessions as visits' => fn ($q) => $q->where('status', 'done')])
            ->withSum(['sessions as spent' => fn ($q) => $q->where('status', 'done')], 'amount')
            ->addSelect(['last_visit_at' => GameSession::selectRaw('MAX(ended_at)')
                ->whereColumn('customer_id', 'customers.id')->where('status', 'done')])
            ->get()
            ->filter(fn (Customer $c) => $c->last_visit_at !== null)
            ->map(fn (Customer $c) => [$c, $this->daysAway($c->last_visit_at, $today)])
            ->filter(fn ($row) => $row[1] >= $days)
            ->sortBy([[fn ($row) => $row[1], 'asc'], [fn ($row) => $row[0]->id, 'asc']]) // lapsed most recently first: easiest to win back
            ->values();

        $latest = WinbackOffer::with('invoice:id,number')
            ->whereIn('id', WinbackOffer::selectRaw('MAX(id)')->whereIn('customer_id', $customers->map(fn ($r) => $r[0]->id))->groupBy('customer_id'))
            ->get()->keyBy('customer_id');

        $since = now()->subDays(30);
        $recent = WinbackOffer::where('sent_at', '>=', $since)->with('invoice:id,number,total')->get();
        $returned = $recent->whereNotNull('returned_at');

        return [
            'days' => $days,
            'settings' => $settings,
            'shop_name' => config('app.shop_name'),
            'customers' => $customers->map(fn ($row) => [
                ...$this->presentCustomer($row[0]),
                'days_away' => $row[1],
                'offer' => $latest->get($row[0]->id)?->present(),
            ])->all(),
            'stats' => [ // offers sent in the last 30 days
                'sent' => $recent->count(),
                'returned' => $returned->count(),
                'bonus_given' => (int) $returned->sum('bonus_credits'),
                'revenue' => round((float) $returned->sum(fn (WinbackOffer $o) => (float) ($o->invoice?->total ?? 0)), 2),
            ],
            'recent' => WinbackOffer::with(['customer:id,name,phone', 'invoice:id,number'])->latest('sent_at')->latest('id')->limit(30)->get()
                ->map(fn (WinbackOffer $o) => [...$o->present(), 'customer_name' => $o->customer?->name, 'customer_phone' => $o->customer?->phone])->all(),
        ];
    }

    public function updateSettings(Request $request): array
    {
        $data = $request->validate([
            'after_days' => ['required', 'integer', 'min:1', 'max:365'],
            'bonus' => ['required', 'integer', 'min:1', 'max:1000'],
            'valid_days' => ['required', 'integer', 'min:1', 'max:60'],
            'message' => ['required', 'string', 'max:700'],
        ], [
            'after_days.*' => 'Enter days away between 1 and 365.',
            'bonus.*' => 'Enter bonus credits between 1 and 1000.',
            'valid_days.*' => 'Enter how long the offer lasts: 1 to 60 days.',
            'message.required' => 'Write the WhatsApp message.',
            'message.max' => 'Keep the message under 700 characters.',
        ]);
        Winback::saveSettings([...$data, 'message' => trim($data['message'])]);

        return ['settings' => Winback::settings()];
    }

    /**
     * Record an offer as sent, with the bonus and length shown in the message. A newer offer replaces one still open,
     * so a customer only ever has one.
     */
    public function send(Request $request, Customer $customer): JsonResponse
    {
        $data = $request->validate([
            'bonus_credits' => ['required', 'integer', 'min:1', 'max:1000'],
            'valid_days' => ['required', 'integer', 'min:1', 'max:60'],
        ]);
        $last = $customer->sessions()->where('status', 'done')->max('ended_at');
        $today = now()->setTimezone(config('app.shop_timezone'))->startOfDay();

        $offer = DB::transaction(function () use ($customer, $data, $last, $today) {
            WinbackOffer::where('customer_id', $customer->id)->open()->update(['expires_at' => now()]);

            return WinbackOffer::create([
                'customer_id' => $customer->id,
                'bonus_credits' => $data['bonus_credits'],
                'days_away' => $last ? min(65535, $this->daysAway(Carbon::parse($last), $today)) : 0,
                'sent_at' => now(),
                'expires_at' => Winback::expiry($data['valid_days']),
            ]);
        });

        return response()->json(['offer' => $offer->present()], 201);
    }

    /** Whole shop days between the last visit and today. */
    private function daysAway($lastVisit, Carbon $today): int
    {
        $day = Carbon::parse($lastVisit)->setTimezone(config('app.shop_timezone'))->startOfDay();

        return (int) $day->diffInDays($today);
    }

    private function presentCustomer(Customer $c): array
    {
        return [
            'id' => $c->id,
            'name' => $c->name,
            'phone' => $c->phone,
            'visits' => (int) $c->visits,
            'spent' => round((float) $c->spent, 2),
            'credits' => $c->credits(),
            'last_visit_at' => Carbon::parse($c->last_visit_at)->toIso8601ZuluString(),
        ];
    }
}
