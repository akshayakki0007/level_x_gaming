<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\GameType;
use App\Models\Invoice;
use App\Models\Resource;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** Loyalty credits: 10 per paid visit, redeemable from 100 at ₹1 each. */
class VisitCreditsApiTest extends TestCase
{
    use RefreshDatabase;

    private const PHONE = '9876543210';

    private Resource $ps5;

    protected function setUp(): void
    {
        parent::setUp();
        config(['app.shop_timezone' => 'Asia/Kolkata']);
        Carbon::setTestNow(Carbon::parse('2026-12-28 12:00:00', 'Asia/Kolkata'));
        Sanctum::actingAs(User::factory()->create(), ['admin']);
        $this->ps5 = Resource::create(['name' => 'PS5 1', 'game_type_id' => GameType::where('slug', 'ps5')->value('id')]);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    /** A finished ₹150 session. */
    private function played(): int
    {
        $id = $this->postJson("/api/admin/stations/{$this->ps5->id}/sessions")->assertCreated()->json('station.session.id');
        Carbon::setTestNow(now()->addMinutes(10));
        $this->postJson("/api/admin/sessions/$id/finish")->assertOk();

        return $id;
    }

    private function body(array $ids, array $extra = []): array
    {
        return ['session_ids' => $ids, 'customer_name' => 'Ravi', 'customer_phone' => self::PHONE, 'payment_mode' => 'cash', ...$extra];
    }

    private function pay(array $ids, array $extra = []): array
    {
        return $this->postJson('/api/admin/invoices', $this->body($ids, $extra))->assertCreated()->json('invoice');
    }

    private function credits(string $phone = self::PHONE): ?int
    {
        return collect($this->getJson('/api/admin/customers')->assertOk()->json('customers'))->firstWhere('phone', $phone)['credits'] ?? null;
    }

    /** Ravi with $credits from an earlier visit. */
    private function raviWith(int $credits): Customer
    {
        $ravi = Customer::create(['name' => 'Ravi', 'phone' => self::PHONE]);
        Invoice::create([
            'number' => 'OLD-1', 'customer_id' => $ravi->id, 'customer_name' => 'Ravi', 'customer_phone' => self::PHONE, 'items' => [],
            'gaming_total' => 150, 'accessories_total' => 0, 'subtotal' => 150, 'total' => 150, 'visit_credits' => $credits,
            'payment_mode' => 'cash', 'paid_at' => now()->subDays(3),
        ]);

        return $ravi;
    }

    public function test_each_paid_bill_earns_ten_credits_however_many_stations(): void
    {
        $this->pay([$this->played(), $this->played()]);
        $this->assertSame(10, $this->credits());
        $this->pay([$this->played()]);
        $this->assertSame(20, $this->credits());
        $this->assertSame(['per_visit' => 10, 'redeem_at' => 100, 'rupees' => 1], $this->getJson('/api/admin/customers')->json('credit_rules'));
    }

    public function test_nothing_is_earned_before_paying_or_without_gaming(): void
    {
        Customer::create(['name' => 'Ravi', 'phone' => self::PHONE]);
        $a = $this->played();
        $this->postJson('/api/admin/invoices/preview', $this->body([$a]))->assertOk();
        $this->assertSame(0, $this->credits());

        $this->patchJson("/api/admin/billing/$a", ['play_amount' => 0])->assertOk();
        $this->pay([$a]);
        $this->assertSame(0, $this->credits());
    }

    public function test_ten_visits_then_redeem(): void
    {
        for ($i = 0; $i < 10; $i++) {
            $this->pay([$this->played()]);
        }
        $this->assertSame(100, $this->credits());

        $a = $this->played();
        $this->postJson('/api/admin/invoices/preview', $this->body([$a], ['redeem_credits' => true]))->assertOk()
            ->assertJsonPath('invoice.credits_redeemed', 100)->assertJsonPath('invoice.credit_discount', 100)->assertJsonPath('invoice.total', 50);
        $this->assertSame(100, $this->credits());

        $paid = $this->pay([$a], ['redeem_credits' => true]);
        $this->assertEquals([100, 100, 50], [$paid['credits_redeemed'], $paid['credit_discount'], $paid['total']]);
        $this->assertSame(10, $this->credits()); // 100 used, 10 earned for this visit
    }

    public function test_redeeming_needs_a_hundred_credits_and_a_known_customer(): void
    {
        $this->raviWith(99);
        $a = $this->played();
        foreach (['/api/admin/invoices/preview', '/api/admin/invoices'] as $url) {
            $this->postJson($url, $this->body([$a], ['redeem_credits' => true]))->assertStatus(422)->assertJsonValidationErrors('redeem_credits');
            $this->postJson($url, $this->body([$a], ['redeem_credits' => true, 'customer_phone' => '9000000000']))->assertStatus(422);
            $this->postJson($url, ['session_ids' => [$a], 'payment_mode' => 'cash', 'redeem_credits' => true])->assertStatus(422);
        }
        $this->assertSame(1, Invoice::count());
        $this->assertSame(99, $this->credits());
    }

    public function test_a_small_bill_uses_only_the_credits_it_needs_after_the_discount(): void
    {
        $this->raviWith(120);
        $paid = $this->pay([$this->played()], ['redeem_credits' => true, 'adjustment' => ['type' => 'flat', 'value' => -89.5]]);
        $this->assertEquals([61, 60.5, 0], [$paid['credits_redeemed'], $paid['credit_discount'], $paid['total']]);
        $this->assertSame(69, $this->credits());
    }

    public function test_deleting_an_invoice_undoes_its_credits(): void
    {
        $this->raviWith(100);
        $a = $this->played();
        $paid = $this->pay([$a], ['redeem_credits' => true]);
        $this->assertSame(10, $this->credits());

        $this->deleteJson("/api/admin/invoices/{$paid['id']}")->assertNoContent();
        $this->assertSame(100, $this->credits());
        $this->pay([$a]);
        $this->assertSame(110, $this->credits());
    }

    public function test_correcting_the_customer_moves_the_credits_earned(): void
    {
        $paid = $this->pay([$this->played()]);
        $asha = Customer::create(['name' => 'Asha', 'phone' => '9123456789']);
        $url = "/api/admin/invoices/{$paid['id']}";

        $this->putJson($url, ['customer_name' => 'Asha', 'customer_phone' => $asha->phone, 'payment_mode' => 'cash'])->assertOk();
        $this->assertSame([0, 10], [$this->credits(), $this->credits($asha->phone)]);

        $this->putJson($url, ['payment_mode' => 'cash'])->assertOk();
        $this->assertSame(0, $this->credits($asha->phone));
    }

    public function test_an_invoice_with_credits_redeemed_keeps_its_customer(): void
    {
        $this->raviWith(100);
        $url = '/api/admin/invoices/'.$this->pay([$this->played()], ['redeem_credits' => true])['id'];

        $this->putJson($url, ['customer_name' => 'Asha', 'customer_phone' => '9123456789', 'payment_mode' => 'upi'])
            ->assertStatus(422)->assertJsonValidationErrors('customer_phone');
        $this->putJson($url, ['customer_name' => 'Ravi K', 'customer_phone' => self::PHONE, 'payment_mode' => 'upi'])->assertOk();
        $this->assertSame(10, $this->credits());
    }

    public function test_a_bill_without_a_phone_earns_when_the_number_is_added_later(): void
    {
        $id = $this->postJson('/api/admin/invoices', ['session_ids' => [$this->played()], 'payment_mode' => 'cash'])->assertCreated()->json('invoice.id');
        $this->putJson("/api/admin/invoices/$id", ['customer_name' => 'Ravi', 'customer_phone' => self::PHONE, 'payment_mode' => 'cash'])->assertOk();
        $this->assertSame(10, $this->credits());
    }

    public function test_the_invoice_shows_credits_earned_and_the_balance_after_it(): void
    {
        $shown = fn (array $i) => [$i['credits_earned'], $i['credits_balance']];
        $preview = fn (array $body) => $this->postJson('/api/admin/invoices/preview', $body)->assertOk()->json('invoice');

        $a = $this->played();
        $this->assertSame([10, 10], $shown($preview($this->body([$a])))); // new customer
        $this->assertSame([0, null], $shown($preview(['session_ids' => [$a]]))); // walk-in
        $this->assertSame([0, null], $shown($preview(['session_ids' => [$a], 'customer_phone' => self::PHONE]))); // no name: not saved

        $this->raviWith(100);
        $redeem = $this->body([$a], ['redeem_credits' => true]);
        $this->assertSame([10, 10], $shown($preview($redeem)));
        $this->assertSame([10, 10], $shown($this->pay([$a], ['redeem_credits' => true])));
        $this->assertSame([10, 20], $shown($this->pay([$this->played()])));
        $walkIn = $this->postJson('/api/admin/invoices', ['session_ids' => [$this->played()], 'payment_mode' => 'cash'])->assertCreated()->json('invoice');
        $this->assertSame([0, null], $shown($walkIn));

        // Each invoice keeps its own balance when shown again from the report.
        $rows = $this->getJson('/api/admin/reports/revenue?from=2026-12-28&to=2026-12-28')->assertOk()->json('invoices');
        $this->assertSame([[0, null], [10, 20], [10, 10]], array_map($shown, $rows));
    }

    public function test_credits_can_be_added_and_removed_by_hand(): void
    {
        $ravi = $this->raviWith(10);
        $url = "/api/admin/customers/{$ravi->id}/credits";

        $this->postJson($url, ['credits' => 100, 'note' => ' Birthday '])->assertCreated()->assertJsonPath('customer.credits', 110);
        $this->postJson($url, ['credits' => -20])->assertCreated()->assertJsonPath('customer.credits', 90);
        $this->postJson($url, ['credits' => -91])->assertStatus(422)->assertJsonValidationErrors('credits');
        foreach ([0, 1.5, 'abc', null, 100001] as $bad) {
            $this->postJson($url, ['credits' => $bad])->assertStatus(422)->assertJsonValidationErrors('credits');
        }
        $this->assertSame(90, $this->credits());
        $rows = $this->getJson($url)->assertOk()->json('adjustments');
        $this->assertSame([[-20, null], [100, 'Birthday']], array_map(fn ($a) => [$a['credits'], $a['note']], $rows));

        $this->app['auth']->forgetGuards();
        $this->postJson($url, ['credits' => 5])->assertStatus(401);
    }

    public function test_credits_added_by_hand_can_be_redeemed_and_show_on_later_invoices_only(): void
    {
        $ravi = $this->raviWith(0);
        $first = $this->pay([$this->played()]);
        Carbon::setTestNow(now()->addMinute());
        $this->postJson("/api/admin/customers/{$ravi->id}/credits", ['credits' => 100])->assertCreated();

        $second = $this->pay([$this->played()], ['redeem_credits' => true]);
        $this->assertSame([100, 20], [$second['credits_redeemed'], $second['credits_balance']]);
        $this->assertSame(20, $this->credits());
        $rows = $this->getJson('/api/admin/reports/revenue?from=2026-12-28&to=2026-12-28')->assertOk()->json('invoices');
        $this->assertSame([20, 10], array_column($rows, 'credits_balance'));
        $this->assertSame($first['credits_balance'], $rows[1]['credits_balance']);

        $this->deleteJson("/api/admin/customers/{$ravi->id}")->assertNoContent();
        $this->assertDatabaseCount('credit_adjustments', 0);
    }

    public function test_reports_count_redeemed_credits_as_a_discount(): void
    {
        $this->raviWith(100);
        $this->pay([$this->played()], ['redeem_credits' => true, 'adjustment' => ['type' => 'flat', 'value' => -20]]);
        $s = $this->getJson('/api/admin/reports/revenue?from=2026-12-28&to=2026-12-28')->assertOk()->json('summary');
        $this->assertEquals([150, 120, 30], [$s['bill_amount'], $s['discounts'], $s['total']]);
    }
}
