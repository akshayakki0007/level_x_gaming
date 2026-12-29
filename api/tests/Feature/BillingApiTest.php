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

class BillingApiTest extends TestCase
{
    use RefreshDatabase;

    private Resource $ps5;

    protected function setUp(): void
    {
        parent::setUp();
        config(['app.shop_timezone' => 'Asia/Kolkata', 'app.shop_name' => 'LEVEL X Esport Arena']);
        Carbon::setTestNow(Carbon::parse('2026-12-28 18:00:00', 'Asia/Kolkata'));
        Sanctum::actingAs(User::factory()->create(), ['admin']);
        $this->ps5 = Resource::create(['name' => 'PS5 1', 'game_type_id' => GameType::where('slug', 'ps5')->value('id')]);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function later(int $minutes): void
    {
        Carbon::setTestNow(now()->addMinutes($minutes));
    }

    /** Play $minutes on PS5 1 (₹150 per hour for 1 player) with optional accessories, then press Done. */
    private function played(int $minutes, array $accessories = [], array $customer = []): int
    {
        $id = $this->postJson("/api/admin/stations/{$this->ps5->id}/sessions")->assertCreated()->json('station.session.id');
        if ($accessories || $customer) {
            $this->patchJson("/api/admin/sessions/$id", array_filter(['accessories' => $accessories ?: null, ...$customer]))->assertOk();
        }
        $this->later($minutes);
        $this->postJson("/api/admin/sessions/$id/finish")->assertOk();

        return $id;
    }

    public function test_guests_get_401(): void
    {
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/admin/billing')->assertStatus(401);
        $this->postJson('/api/admin/invoices', [])->assertStatus(401);
    }

    public function test_finished_sessions_wait_on_the_billing_panel_with_their_cost_split(): void
    {
        $pad = GameType::where('slug', 'ps5')->first()->accessories()->create(['name' => 'Controller', 'billing' => 'fixed', 'price' => 10]);
        $id = $this->played(70, [['id' => $pad->id, 'qty' => 2]], ['customer_name' => 'test', 'customer_phone' => '8793575629']);

        $res = $this->getJson('/api/admin/billing')->assertOk();
        $s = $res->json('sessions.0');
        $this->assertSame($id, $s['id']);
        $this->assertSame(['PS5 1', 2, 300, 20, 320, 'test'], [$s['station'], $s['intervals'], $s['play_amount'], $s['accessories_amount'], $s['amount'], $s['customer_name']]);
        $this->assertEquals(0, $res->json('revenue_today'));
    }

    public function test_preview_then_mark_as_paid_with_a_discount(): void
    {
        $pad = GameType::where('slug', 'ps5')->first()->accessories()->create(['name' => 'Controller', 'billing' => 'fixed', 'price' => 10]);
        $a = $this->played(30, [['id' => $pad->id, 'qty' => 1]]);
        $b = $this->played(60);
        $body = [
            'session_ids' => [$a, $b],
            'adjustment' => ['type' => 'percent', 'value' => 10, 'accessories' => false],
            'customer_name' => 'Ravi', 'customer_phone' => '9876543210',
        ];

        $preview = $this->postJson('/api/admin/invoices/preview', $body)->assertOk()->json('invoice');
        // Gaming 150 + 150, accessories 10. 10% off gaming only = −30.
        $this->assertSame(['INV-20261228-0001', 300, 10, -30, 280, false], [
            $preview['number'], $preview['gaming_total'], $preview['accessories_total'], $preview['adjustment'], $preview['total'], $preview['paid'],
        ]);
        $this->assertSame('Base (1P) × 1 unit (60 min)', $preview['items'][0]['lines'][0]['label']);
        $this->assertSame(['label' => 'Controller × 1', 'amount' => 10], $preview['items'][0]['lines'][1]);
        $this->assertSame(0, Invoice::count());

        $this->postJson('/api/admin/invoices', $body)->assertStatus(422)->assertJsonValidationErrors('payment_mode');
        $paid = $this->postJson('/api/admin/invoices', [...$body, 'payment_mode' => 'upi'])->assertCreated()->json('invoice');
        $this->assertSame(['INV-20261228-0001', 280, 'upi', true, 'Ravi'], [$paid['number'], $paid['total'], $paid['payment_mode'], $paid['paid'], $paid['customer_name']]);

        $this->assertSame([], $this->getJson('/api/admin/billing')->json('sessions'));
        $this->assertEquals(280, $this->getJson('/api/admin/billing')->json('revenue_today'));
        $this->assertNotNull(Customer::where('phone', '9876543210')->first());
        // Already billed.
        $this->postJson('/api/admin/invoices', [...$body, 'payment_mode' => 'cash'])->assertStatus(422)->assertJsonValidationErrors('session_ids');
        // The next invoice that day gets the next number.
        $c = $this->played(10);
        $this->postJson('/api/admin/invoices', ['session_ids' => [$c], 'payment_mode' => 'cash'])->assertCreated()->assertJsonPath('invoice.number', 'INV-20261228-0002');
    }

    public function test_a_discount_never_goes_below_zero_and_an_increase_adds(): void
    {
        $a = $this->played(30);
        $this->postJson('/api/admin/invoices/preview', ['session_ids' => [$a], 'adjustment' => ['type' => 'flat', 'value' => -500]])
            ->assertOk()->assertJsonPath('invoice.adjustment', -150)->assertJsonPath('invoice.total', 0);
        $this->postJson('/api/admin/invoices/preview', ['session_ids' => [$a], 'adjustment' => ['type' => 'flat', 'value' => 20]])
            ->assertOk()->assertJsonPath('invoice.total', 170);
        // A percentage is always a discount, 0–100.
        $this->postJson('/api/admin/invoices/preview', ['session_ids' => [$a], 'adjustment' => ['type' => 'percent', 'value' => 5]])
            ->assertOk()->assertJsonPath('invoice.adjustment', -7.5)->assertJsonPath('invoice.total', 142.5);
        $this->postJson('/api/admin/invoices/preview', ['session_ids' => [$a], 'adjustment' => ['type' => 'percent', 'value' => 100]])
            ->assertOk()->assertJsonPath('invoice.total', 0);
        $this->postJson('/api/admin/invoices/preview', ['session_ids' => [$a], 'adjustment' => ['type' => 'percent', 'value' => -5]])
            ->assertStatus(422);
        $this->postJson('/api/admin/invoices/preview', ['session_ids' => [$a], 'adjustment' => ['type' => 'percent', 'value' => 150]])
            ->assertStatus(422);
    }

    public function test_customer_on_the_session_is_used_when_none_is_typed(): void
    {
        $a = $this->played(30, [], ['customer_name' => 'test', 'customer_phone' => '8793575629']);
        $this->postJson('/api/admin/invoices/preview', ['session_ids' => [$a]])
            ->assertOk()->assertJsonPath('invoice.customer_name', 'test')->assertJsonPath('invoice.customer_phone', '8793575629');
    }

    public function test_edit_changes_the_play_charge(): void
    {
        $a = $this->played(30);
        $this->patchJson("/api/admin/billing/$a", ['play_amount' => 99.5])->assertOk()->assertJsonPath('session.amount', 99.5);
        $this->patchJson("/api/admin/billing/$a", ['play_amount' => -1])->assertStatus(422);
    }

    public function test_continue_puts_the_session_back_without_billing_the_gap(): void
    {
        $a = $this->played(30);
        $this->later(15); // sat finished for 15 min

        $this->postJson("/api/admin/billing/$a/continue")->assertOk();
        $s = GameSession::find($a);
        $this->assertSame(['running', 900, null], [$s->status, $s->paused_seconds, $s->ended_at]);
        $this->assertSame('busy', $this->ps5->fresh()->status);
        $this->assertSame([], $this->getJson('/api/admin/billing')->json('sessions'));

        $this->later(10);
        $this->postJson("/api/admin/sessions/$a/finish")->assertOk()->assertJsonPath('session.amount', 150);
        $this->assertSame(2400, GameSession::find($a)->played_seconds);
    }

    public function test_continue_is_refused_while_the_station_is_busy_again(): void
    {
        $a = $this->played(30);
        $this->postJson("/api/admin/stations/{$this->ps5->id}/sessions")->assertCreated();
        $this->postJson("/api/admin/billing/$a/continue")->assertStatus(422);
    }

    public function test_reset_removes_a_finished_session_without_billing_it(): void
    {
        $a = $this->played(30);
        $this->deleteJson("/api/admin/billing/$a")->assertNoContent();
        $this->assertSame(0, GameSession::count());

        $running = $this->postJson("/api/admin/stations/{$this->ps5->id}/sessions")->json('station.session.id');
        $this->deleteJson("/api/admin/billing/$running")->assertStatus(422);
    }

    public function test_the_game_played_is_on_the_invoice_item(): void
    {
        $a = $this->played(60, [], ['game_name' => 'GTA V']);
        $b = $this->played(60);
        $body = ['session_ids' => [$a, $b], 'adjustment' => ['type' => 'flat', 'value' => 0]];
        $items = $this->postJson('/api/admin/invoices/preview', $body)->assertOk()->json('invoice.items');
        $this->assertSame(['GTA V', null], [$items[0]['game'], $items[1]['game']]);
        $this->postJson('/api/admin/invoices', [...$body, 'payment_mode' => 'cash'])->assertCreated()->assertJsonPath('invoice.items.0.game', 'GTA V');
    }

    public function test_continue_keeps_the_game(): void
    {
        $a = $this->played(30, [], ['game_name' => 'Tekken 8']);
        $this->postJson("/api/admin/billing/$a/continue")->assertOk();
        $this->assertSame('Tekken 8', GameSession::find($a)->game_name);
    }

    public function test_a_number_typed_only_at_billing_counts_the_visit_for_that_customer(): void
    {
        $a = $this->played(60);
        $this->postJson('/api/admin/invoices', ['session_ids' => [$a], 'adjustment' => ['type' => 'flat', 'value' => 0],
            'customer_name' => 'Avdhut', 'customer_phone' => '9970729487', 'payment_mode' => 'upi'])->assertCreated();

        $c = collect($this->getJson('/api/admin/customers')->json('customers'))->firstWhere('phone', '9970729487');
        $this->assertSame([1, 150.0], [$c['visits'], (float) $c['spent']]);
        $this->assertSame(Customer::where('phone', '9970729487')->value('id'), GameSession::find($a)->customer_id);
    }
}
