<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CreditAdjustment;
use App\Models\Customer;
use App\Models\GameSession;
use App\Models\Setting;
use App\Services\VisitCredits;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Customer Details: the customer list with visits, time played and money spent (from finished sessions), loyalty credits,
 * add / edit / delete, a customer's visit history, and the shop's default credit limit.
 */
class CustomerController extends Controller
{
    public const DEFAULT_CREDIT = 'default_credit_limit';

    /** All customers, or with ?search= those whose name or phone matches (?limit= caps the list, for lookups). */
    public function index(Request $request): array
    {
        $data = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);
        $search = trim($data['search'] ?? '');

        $customers = Customer::query()
            ->withCredits()
            ->with(['winbackOffers' => fn ($q) => $q->open()->latest('sent_at')])
            ->withCount(['sessions as visits' => fn ($q) => $q->where('status', 'done')])
            ->withSum(['sessions as played_seconds' => fn ($q) => $q->where('status', 'done')], 'played_seconds')
            ->withSum(['sessions as spent' => fn ($q) => $q->where('status', 'done')], 'amount')
            ->when($search !== '', fn ($q) => $q->where(fn ($w) => $w
                ->where('name', 'like', '%'.addcslashes($search, '%_\\').'%')
                ->orWhere('phone', 'like', '%'.addcslashes($search, '%_\\').'%')))
            ->orderBy('name')->orderBy('id')
            ->when($data['limit'] ?? null, fn ($q, $n) => $q->limit($n))
            ->get();

        return [
            'customers' => $customers->map(fn (Customer $c) => $this->present($c))->values(),
            'stats' => [
                'total' => Customer::count(),
                'new_this_month' => Customer::where('created_at', '>=', now()->setTimezone(config('app.shop_timezone'))->startOfMonth())->count(),
            ],
            'default_credit' => $this->defaultCredit(),
            'credit_rules' => VisitCredits::rules(),
        ];
    }

    public function store(Request $request): JsonResponse
    {
        $customer = Customer::create($this->validated($request));

        return response()->json(['customer' => $this->present($this->withStats($customer))], 201);
    }

    public function update(Request $request, Customer $customer): array
    {
        $customer->update($this->validated($request, $customer->id));

        return ['customer' => $this->present($this->withStats($customer))];
    }

    /** Their past sessions keep the name and phone typed at the time. */
    public function destroy(Customer $customer): Response
    {
        $customer->delete();

        return response()->noContent();
    }

    /** Visit history: finished sessions, newest first. */
    public function sessions(Customer $customer): array
    {
        $sessions = $customer->sessions()->where('status', 'done')->with('resource:id,name')->latest('started_at')->limit(200)->get();

        return ['sessions' => $sessions->map(fn (GameSession $s) => [
            'id' => $s->id,
            'station' => $s->resource?->name,
            'players' => $s->players,
            'started_at' => $s->started_at->toIso8601ZuluString(),
            'ended_at' => $s->ended_at?->toIso8601ZuluString(),
            'played_seconds' => (int) $s->played_seconds,
            'amount' => (float) $s->amount,
            'note' => $s->note,
        ])->values()];
    }

    /** Loyalty credits added or removed by hand, newest first. */
    public function credits(Customer $customer): array
    {
        return ['adjustments' => $customer->creditAdjustments()->latest('id')->limit(50)->get()->map(fn (CreditAdjustment $a) => [
            'id' => $a->id,
            'credits' => $a->credits,
            'note' => $a->note,
            'created_at' => $a->created_at->toIso8601ZuluString(),
        ])->values()];
    }

    /** Add loyalty credits by hand, or remove some (a negative number); never more than the customer has. */
    public function adjustCredits(Request $request, Customer $customer): JsonResponse
    {
        $data = $request->validate([
            'credits' => ['required', 'integer', 'between:-100000,100000', 'not_in:0'],
            'note' => ['nullable', 'string', 'max:200'],
        ], [
            'credits.*' => 'Enter a whole number like 50, or -20 to remove credits.',
        ]);
        $customer = DB::transaction(function () use ($customer, $data) {
            Customer::whereKey($customer->id)->lockForUpdate()->firstOrFail(); // billing locks it too while redeeming
            $balance = $this->withStats($customer)->credits();
            if ($data['credits'] < 0 && $balance + $data['credits'] < 0) {
                throw ValidationException::withMessages(['credits' => "You can’t remove more than they have ($balance)."]);
            }
            $customer->creditAdjustments()->create(['credits' => $data['credits'], 'note' => trim($data['note'] ?? '') ?: null]);

            return $this->withStats($customer);
        });

        return response()->json(['customer' => $this->present($customer)], 201);
    }

    /** Default credit limit for customers without their own; 0 or empty = no limit. */
    public function setDefaultCredit(Request $request): array
    {
        $data = $request->validate(['value' => ['nullable', 'numeric', 'min:0', 'max:1000000']]);
        Setting::put(self::DEFAULT_CREDIT, isset($data['value']) ? (string) round((float) $data['value'], 2) : null);

        return ['default_credit' => $this->defaultCredit()];
    }

    private function validated(Request $request, ?int $ignoreId = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'phone' => ['required', 'regex:/^\d{10}$/', Rule::unique('customers', 'phone')->ignore($ignoreId)],
            'credit_limit' => ['nullable', 'numeric', 'min:0', 'max:1000000'],
        ], [
            'phone.regex' => 'Enter a 10-digit mobile number.',
            'phone.unique' => 'A customer with this mobile number already exists.',
        ]);
        $data['name'] = trim($data['name']);

        return $data;
    }

    private function withStats(Customer $c): Customer
    {
        return Customer::whereKey($c->id)
            ->withCredits()
            ->withCount(['sessions as visits' => fn ($q) => $q->where('status', 'done')])
            ->withSum(['sessions as played_seconds' => fn ($q) => $q->where('status', 'done')], 'played_seconds')
            ->withSum(['sessions as spent' => fn ($q) => $q->where('status', 'done')], 'amount')
            ->firstOrFail();
    }

    private function defaultCredit(): float
    {
        return (float) Setting::get(self::DEFAULT_CREDIT, '0');
    }

    private function present(Customer $c): array
    {
        return [
            'id' => $c->id,
            'name' => $c->name,
            'phone' => $c->phone,
            'credit_limit' => $c->credit_limit === null ? null : (float) $c->credit_limit,
            'created_at' => $c->created_at->toIso8601ZuluString(),
            'visits' => (int) ($c->visits ?? 0),
            'credits' => $c->credits(),
            'played_seconds' => (int) ($c->played_seconds ?? 0),
            'spent' => round((float) ($c->spent ?? 0), 2),
            // Win Back offer waiting to be used (Billing shows it); only loaded for the list.
            'winback_offer' => $c->relationLoaded('winbackOffers') ? $c->winbackOffers->first()?->present() : null,
        ];
    }
}
