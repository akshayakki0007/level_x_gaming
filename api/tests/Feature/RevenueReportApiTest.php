<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\GameSession;
use App\Models\GameType;
use App\Models\Invoice;
use App\Models\Resource;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RevenueReportApiTest extends TestCase
{
    use RefreshDatabase;

    private const TZ = 'Asia/Kolkata';

    private int $seq = 0;

    protected function setUp(): void
    {
        parent::setUp();
        config(['app.shop_timezone' => self::TZ, 'app.shop_name' => 'Test Arena']);
        Carbon::setTestNow(Carbon::parse('2026-12-27 20:00:00', self::TZ));
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function signIn(): void
    {
        Sanctum::actingAs(User::factory()->create(), ['admin']);
    }

    /** A paid invoice at $paidAt (shop time) for one session on a new station. */
    private function invoice(string $paidAt, float $subtotal, float $adjustment, string $mode, array $extra = []): Invoice
    {
        $this->seq++;
        $r = Resource::create(['name' => "PS5 {$this->seq}", 'game_type_id' => GameType::where('slug', 'ps5')->value('id')]);
        $s = GameSession::create([
            'resource_id' => $r->id, 'game_type_id' => $r->game_type_id, 'status' => 'done', 'players' => 1, 'interval_min' => 60,
            'accessories' => [], 'started_at' => now()->subHour(), 'ended_at' => now(), 'played_seconds' => 729, 'amount' => $subtotal,
            'play_amount' => $subtotal, 'accessories_amount' => 0, 'intervals' => 1,
        ]);
        $inv = Invoice::create([
            'number' => sprintf('INV-20261227-%04d', $this->seq), 'items' => [[
                'session_id' => $s->id, 'station' => $r->name, 'type_name' => 'PlayStation (PS5)', 'started_at' => '2026-12-27T06:25:00Z',
                'ended_at' => '2026-12-27T06:37:09Z', 'played_seconds' => 729, 'lines' => [['label' => 'Base', 'amount' => $subtotal]],
                'play_amount' => $subtotal, 'accessories_amount' => 0,
            ]],
            'gaming_total' => $subtotal, 'accessories_total' => 0, 'subtotal' => $subtotal, 'adjustment' => $adjustment,
            'total' => $subtotal + $adjustment, 'payment_mode' => $mode, 'paid_at' => Carbon::parse($paidAt, self::TZ)->utc(), ...$extra,
        ]);
        $s->update(['invoice_id' => $inv->id]);

        return $inv;
    }

    public function test_needs_login(): void
    {
        $this->getJson('/api/admin/reports/revenue?from=2026-12-27&to=2026-12-27')->assertUnauthorized();
    }

    public function test_lists_the_days_invoices_with_totals(): void
    {
        $this->invoice('2026-12-26 23:59', 999, 0, 'cash');                  // day before: left out
        $this->invoice('2026-12-27 12:18', 180, 0, 'upi');
        $this->invoice('2026-12-27 09:00', 200, -20, 'cash', ['customer_name' => 'Ravi']);
        $this->invoice('2026-12-27 15:00', 100, 10, 'card');                  // an increase is not a discount
        $this->signIn();

        $res = $this->getJson('/api/admin/reports/revenue?from=2026-12-27&to=2026-12-27')->assertOk();

        $res->assertJsonPath('summary.invoices', 3)
            ->assertJsonPath('summary.total', 470)
            ->assertJsonPath('summary.cash', 180)
            ->assertJsonPath('summary.online', 290)
            ->assertJsonPath('summary.bill_amount', 480)
            ->assertJsonPath('summary.discounts', 20)
            ->assertJsonCount(3, 'invoices')
            ->assertJsonPath('invoices.0.number', 'INV-20261227-0004')   // newest first
            ->assertJsonPath('invoices.1.stations', ['PS5 2'])
            ->assertJsonPath('invoices.1.played_seconds', 729)
            ->assertJsonPath('invoices.1.time', '12:18')
            ->assertJsonPath('invoices.2.customer_name', 'Ravi')
            ->assertJsonPath('invoices.2.shop_name', 'Test Arena');
    }

    public function test_no_discount_is_plain_zero(): void
    {
        $this->invoice('2026-12-27 12:18', 180, 0, 'upi');
        $this->signIn();

        $json = $this->getJson('/api/admin/reports/revenue?from=2026-12-27&to=2026-12-27')->getContent();
        $this->assertStringContainsString('"discounts":0', $json);
        $this->assertStringNotContainsString('"discounts":-0', $json);
    }

    public function test_rejects_bad_spans(): void
    {
        $this->signIn();
        $this->getJson('/api/admin/reports/revenue?from=2026-12-28&to=2026-12-27')->assertUnprocessable()->assertJsonValidationErrors('to');
        $this->getJson('/api/admin/reports/revenue?from=2025-01-01&to=2026-12-27')->assertUnprocessable()->assertJsonValidationErrors('to');
    }

    public function test_edit_changes_customer_and_payment_mode_only(): void
    {
        $inv = $this->invoice('2026-12-27 12:18', 180, 0, 'upi');
        $this->signIn();

        $this->putJson("/api/admin/invoices/{$inv->id}", [
            'customer_name' => ' Asha ', 'customer_phone' => '9123456789', 'payment_mode' => 'cash', 'total' => 1,
        ])->assertOk()
            ->assertJsonPath('invoice.customer_name', 'Asha')
            ->assertJsonPath('invoice.payment_mode', 'cash')
            ->assertJsonPath('invoice.total', 180)
            ->assertJsonPath('invoice.stations', ['PS5 1']);

        $customer = Customer::where('phone', '9123456789')->first();
        $this->assertNotNull($customer);
        $this->assertSame($customer->id, $inv->fresh()->customer_id);

        $this->putJson("/api/admin/invoices/{$inv->id}", ['customer_name' => '', 'customer_phone' => '', 'payment_mode' => 'card'])
            ->assertOk()->assertJsonPath('invoice.customer_name', null);
        $this->assertNull($inv->fresh()->customer_id);
    }

    public function test_edit_checks_its_fields(): void
    {
        $inv = $this->invoice('2026-12-27 12:18', 180, 0, 'upi');
        $this->signIn();

        $this->putJson("/api/admin/invoices/{$inv->id}", ['customer_phone' => '123', 'payment_mode' => 'gold'])
            ->assertUnprocessable()->assertJsonValidationErrors(['customer_phone', 'payment_mode']);
    }

    public function test_delete_sends_sessions_back_to_billing(): void
    {
        $inv = $this->invoice('2026-12-27 12:18', 180, 0, 'upi');
        $sessionId = $inv->sessions()->value('id');
        $this->signIn();

        $this->deleteJson("/api/admin/invoices/{$inv->id}")->assertNoContent();

        $this->assertNull(Invoice::find($inv->id));
        $this->assertNull(GameSession::find($sessionId)->invoice_id);
        $this->getJson('/api/admin/billing')->assertJsonPath('sessions.0.id', $sessionId);
    }

    public function test_bulk_delete(): void
    {
        $a = $this->invoice('2026-12-27 12:18', 180, 0, 'upi');
        $b = $this->invoice('2026-12-27 13:00', 100, 0, 'cash');
        $c = $this->invoice('2026-12-27 14:00', 50, 0, 'cash');
        $this->signIn();

        $this->postJson('/api/admin/invoices/bulk-delete', ['ids' => [$a->id, $b->id]])->assertOk()->assertJsonPath('deleted', 2);

        $this->assertSame([$c->id], Invoice::pluck('id')->all());
        $this->assertSame(2, GameSession::whereNull('invoice_id')->count());
    }

    public function test_each_invoice_lists_the_games_played(): void
    {
        $with = $this->invoice('2026-12-27 09:00', 100, 0, 'cash');
        $items = $with->items;
        $items[0]['game'] = 'GTA V';
        $items[] = [...$items[0], 'station' => 'PS5 9', 'game' => 'GTA V'];   // same game on two stations: listed once
        $items[] = [...$items[0], 'station' => 'PS5 8', 'game' => null];
        $with->update(['items' => $items]);
        $this->invoice('2026-12-27 10:00', 100, 0, 'cash');                    // an invoice from before games were recorded
        $this->signIn();

        $this->getJson('/api/admin/reports/revenue?from=2026-12-27&to=2026-12-27')->assertOk()
            ->assertJsonPath('invoices.0.games', [])
            ->assertJsonPath('invoices.1.games', ['GTA V']);
    }

    public function test_changing_the_invoice_customer_moves_its_visits(): void
    {
        $inv = $this->invoice('2026-12-27 09:00', 200, 0, 'cash');
        $this->signIn();
        $this->putJson("/api/admin/invoices/{$inv->id}", ['customer_name' => 'Avdhut', 'customer_phone' => '9970729487', 'payment_mode' => 'cash'])->assertOk();
        $avdhut = Customer::where('phone', '9970729487')->value('id');
        $this->assertSame([$avdhut], GameSession::where('invoice_id', $inv->id)->pluck('customer_id')->all());

        $this->putJson("/api/admin/invoices/{$inv->id}", ['customer_name' => '', 'customer_phone' => '', 'payment_mode' => 'cash'])->assertOk();
        $this->assertSame([null], GameSession::where('invoice_id', $inv->id)->pluck('customer_id')->all());
    }
}
