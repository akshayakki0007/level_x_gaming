<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\ShopDaySpan;
use App\Http\Controllers\Controller;
use App\Models\GameSession;
use App\Models\Invoice;
use App\Services\CustomerDirectory;
use App\Services\Winback;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Reports → Daily Revenue: paid invoices for a span of shop days with their totals.
 * An invoice's customer and payment mode can be corrected; its amounts cannot.
 * Deleting an invoice puts its sessions back on the Dashboard's Billing panel.
 */
class InvoiceController extends Controller
{
    use ShopDaySpan;

    public function index(Request $request): array
    {
        [$from, $end] = $this->shopDaySpan($request);

        $invoices = Invoice::select('invoices.*')->withCreditBalance()
            ->where('paid_at', '>=', $from->copy()->utc())
            ->where('paid_at', '<', $end->copy()->utc())
            ->orderByDesc('paid_at')->orderByDesc('id')
            ->get();

        $cash = (float) $invoices->where('payment_mode', 'cash')->sum('total');
        $total = (float) $invoices->sum('total');

        return [
            'from' => $from->toDateString(),
            'to' => $end->copy()->subDay()->toDateString(),
            'summary' => [
                'total' => round($total, 2),
                'cash' => round($cash, 2),
                'online' => round($total - $cash, 2),
                'invoices' => $invoices->count(),
                'bill_amount' => round((float) $invoices->sum('subtotal'), 2),
                // Credits redeemed are money off too.
                'discounts' => round(abs((float) $invoices->where('adjustment', '<', 0)->sum('adjustment')) + (float) $invoices->sum('credit_discount'), 2),
            ],
            'invoices' => $invoices->map(fn (Invoice $i) => $this->present($i))->values(),
        ];
    }

    /** Correct who was billed and how they paid. */
    public function update(Request $request, Invoice $invoice): array
    {
        $data = $request->validate([
            'customer_name' => ['nullable', 'string', 'max:100'],
            'customer_phone' => ['nullable', 'regex:/^\d{10}$/'],
            'payment_mode' => ['required', Rule::in(BillingController::PAYMENT_MODES)],
        ], [
            'customer_phone.regex' => 'Enter a 10-digit mobile number.',
            'payment_mode.required' => 'Choose a payment mode.',
        ]);
        $name = trim((string) ($data['customer_name'] ?? '')) ?: null;
        $phone = $data['customer_phone'] ?? null;
        // The credits came out of this customer's balance, so the bill can't become someone else's.
        if ($invoice->credits_redeemed > 0 && $phone !== $invoice->customer_phone) {
            throw ValidationException::withMessages([
                'customer_phone' => 'Credits were redeemed on this invoice, so its number can’t change. Delete the invoice and bill it again.',
            ]);
        }
        $customer = CustomerDirectory::forPhone($phone, $name);
        if ($invoice->customer_id !== $customer?->id) {
            Winback::unclaim([$invoice->id]); // the bonus was for the old customer's visit
        }

        $invoice->update([
            'customer_id' => $customer?->id,
            'customer_name' => $name ?? $customer?->name,
            'customer_phone' => $phone,
            'payment_mode' => $data['payment_mode'],
        ]);
        // The invoice's sessions count as visits (and its credits are earned) for whoever it is billed to now.
        GameSession::where('invoice_id', $invoice->id)->update(['customer_id' => $customer?->id]);

        return ['invoice' => $this->present($invoice)];
    }

    public function destroy(Invoice $invoice): Response
    {
        $this->remove([$invoice->id]);

        return response()->noContent();
    }

    public function bulkDestroy(Request $request): array
    {
        $data = $request->validate(['ids' => ['required', 'array', 'min:1', 'max:500'], 'ids.*' => ['integer', 'distinct']]);

        return ['deleted' => $this->remove($data['ids'])];
    }

    /** Delete the invoices; their sessions wait on the Billing panel again, and any win-back bonus they earned is removed. */
    private function remove(array $ids): int
    {
        return DB::transaction(function () use ($ids) {
            GameSession::whereIn('invoice_id', $ids)->update(['invoice_id' => null]);
            Winback::unclaim($ids); // a win-back bonus from a deleted bill is taken back

            return Invoice::whereIn('id', $ids)->delete();
        });
    }

    private function present(Invoice $i): array
    {
        $items = collect($i->items);

        return [
            ...$i->receipt(),
            'stations' => $items->pluck('station')->unique()->values()->all(),
            'games' => $items->pluck('game')->filter()->unique()->values()->all(), // invoices from before games were recorded: []
            'played_seconds' => (int) $items->sum('played_seconds'),
        ];
    }
}
