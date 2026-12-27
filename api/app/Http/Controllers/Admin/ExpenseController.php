<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\LedgerCategory;
use App\Models\LedgerEntry;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Reports → Expenses: one month's gaming revenue (paid invoices), other income and expenses, net profit and margin;
 * add, correct and delete income / expense entries, and add categories.
 */
class ExpenseController extends Controller
{
    public const KINDS = ['income', 'expense'];

    public const PAYMENT_TYPES = ['cash', 'online', 'split'];

    public function index(Request $request): array
    {
        $data = $request->validate(['month' => ['required', 'date_format:Y-m']]);
        $tz = config('app.shop_timezone');
        $start = Carbon::createFromFormat('Y-m-d', "{$data['month']}-01", $tz)->startOfDay();
        $end = $start->copy()->addMonth();

        // Summed in the database: only the month's totals are needed here, not the invoices.
        $sums = Invoice::where('paid_at', '>=', $start->copy()->utc())->where('paid_at', '<', $end->copy()->utc())
            ->selectRaw("COALESCE(SUM(total), 0) AS total, COALESCE(SUM(CASE WHEN payment_mode = 'cash' THEN total ELSE 0 END), 0) AS cash")
            ->first();
        $revenue = $this->money((float) $sums->total, (float) $sums->cash, (float) $sums->total - (float) $sums->cash);

        $entries = LedgerEntry::with('category:id,name')
            ->where('entry_date', '>=', $start->toDateString())->where('entry_date', '<', $end->toDateString())
            ->orderByDesc('entry_date')->orderByDesc('id')->get();
        $income = $this->totals($entries->where('kind', 'income'));
        $expenses = $this->totals($entries->where('kind', 'expense'));

        $in = $revenue['total'] + $income['total'];
        $net = $this->money(
            $in - $expenses['total'],
            $revenue['cash'] + $income['cash'] - $expenses['cash'],
            $revenue['online'] + $income['online'] - $expenses['online'],
        );

        return [
            'month' => $data['month'],
            'revenue' => $revenue,
            'income' => $income,
            'expenses' => $expenses,
            'net' => $net,
            'margin' => $in > 0 ? round($net['total'] / $in * 100, 1) : null,
            'entries' => $entries->map(fn (LedgerEntry $e) => $this->present($e))->values(),
            'categories' => $this->categories(),
        ];
    }

    public function store(Request $request): array
    {
        $kind = $request->validate(['kind' => ['required', Rule::in(self::KINDS)]])['kind'];
        $entry = LedgerEntry::create(['kind' => $kind, ...$this->validated($request, $kind)]);

        return ['entry' => $this->present($entry->load('category:id,name'))];
    }

    public function update(Request $request, LedgerEntry $entry): array
    {
        $entry->update($this->validated($request, $entry->kind));

        return ['entry' => $this->present($entry->load('category:id,name'))];
    }

    public function destroy(LedgerEntry $entry): Response
    {
        $entry->delete();

        return response()->noContent();
    }

    public function storeCategory(Request $request): array
    {
        $request->merge(['name' => trim((string) $request->input('name'))]);
        $data = $request->validate([
            'kind' => ['required', Rule::in(self::KINDS)],
            'name' => ['required', 'string', 'max:40', Rule::unique('ledger_categories')->where('kind', $request->input('kind'))],
        ], [
            'name.required' => 'Enter a category name.',
            'name.unique' => 'That category already exists.',
        ]);
        $category = LedgerCategory::create($data);

        return ['category' => ['id' => $category->id, 'name' => $category->name], 'categories' => $this->categories()];
    }

    /** Title, category, amount, date, payment and notes; a split's cash and online parts must add up to the amount. */
    private function validated(Request $request, string $kind): array
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'category_id' => ['required', 'integer', Rule::exists('ledger_categories', 'id')->where('kind', $kind)],
            'amount' => ['required', 'numeric', 'min:0.01', 'max:9999999'],
            'entry_date' => ['required', 'date_format:Y-m-d'],
            'payment_type' => ['required', Rule::in(self::PAYMENT_TYPES)],
            'cash_amount' => ['required_if:payment_type,split', 'nullable', 'numeric', 'min:0'],
            'online_amount' => ['required_if:payment_type,split', 'nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ], [
            'title.required' => 'Enter a title.',
            'category_id.required' => 'Choose a category.',
            'category_id.exists' => 'Choose a category.',
            'amount.required' => 'Enter the amount.',
            'amount.min' => 'Enter an amount above zero.',
            'cash_amount.required_if' => 'Enter the cash part.',
            'online_amount.required_if' => 'Enter the online part.',
        ]);

        $amount = round((float) $data['amount'], 2);
        [$cash, $online] = match ($data['payment_type']) {
            'cash' => [$amount, 0.0],
            'online' => [0.0, $amount],
            'split' => [round((float) $data['cash_amount'], 2), round((float) $data['online_amount'], 2)],
        };
        if (abs($cash + $online - $amount) > 0.001) {
            throw ValidationException::withMessages(['online_amount' => 'Cash and online must add up to the amount.']);
        }

        return [
            'title' => trim($data['title']),
            'ledger_category_id' => $data['category_id'],
            'amount' => $amount,
            'entry_date' => $data['entry_date'],
            'payment_type' => $data['payment_type'],
            'cash_amount' => $cash,
            'online_amount' => $online,
            'notes' => trim((string) ($data['notes'] ?? '')) ?: null,
        ];
    }

    private function categories(): array
    {
        $all = LedgerCategory::orderByDesc('is_default')->orderBy('id')->get(['id', 'kind', 'name']);

        return collect(self::KINDS)->mapWithKeys(fn ($k) => [
            $k => $all->where('kind', $k)->map(fn ($c) => ['id' => $c->id, 'name' => $c->name])->values(),
        ])->all();
    }

    private function totals(Collection $entries): array
    {
        return [
            ...$this->money((float) $entries->sum('amount'), (float) $entries->sum('cash_amount'), (float) $entries->sum('online_amount')),
            'count' => $entries->count(),
        ];
    }

    private function money(float $total, float $cash, float $online): array
    {
        $r = fn ($n) => round($n, 2) + 0.0; // + 0.0 turns -0.0 into 0.0

        return ['total' => $r($total), 'cash' => $r($cash), 'online' => $r($online)];
    }

    private function present(LedgerEntry $e): array
    {
        return [
            'id' => $e->id,
            'kind' => $e->kind,
            'title' => $e->title,
            'category_id' => $e->ledger_category_id,
            'category' => $e->category?->name,
            'amount' => (float) $e->amount,
            'payment_type' => $e->payment_type,
            'cash_amount' => (float) $e->cash_amount,
            'online_amount' => (float) $e->online_amount,
            'entry_date' => $e->entry_date->format('Y-m-d'),
            'notes' => $e->notes,
        ];
    }
}
