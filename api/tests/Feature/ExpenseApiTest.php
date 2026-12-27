<?php

namespace Tests\Feature;

use App\Models\Invoice;
use App\Models\LedgerCategory;
use App\Models\LedgerEntry;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ExpenseApiTest extends TestCase
{
    use RefreshDatabase;

    private const TZ = 'Asia/Kolkata';

    protected function setUp(): void
    {
        parent::setUp();
        config(['app.shop_timezone' => self::TZ]);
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

    private function cat(string $kind, string $name): int
    {
        return LedgerCategory::where('kind', $kind)->where('name', $name)->value('id');
    }

    private function invoice(string $paidAt, float $total, string $mode): void
    {
        static $n = 0;
        $n++;
        Invoice::create([
            'number' => sprintf('INV-T-%04d', $n), 'items' => [], 'gaming_total' => $total, 'accessories_total' => 0, 'subtotal' => $total,
            'adjustment' => 0, 'total' => $total, 'payment_mode' => $mode, 'paid_at' => Carbon::parse($paidAt, self::TZ)->utc(),
        ]);
    }

    private function entry(string $kind, string $category, float $amount, string $date, string $type = 'cash', array $extra = []): array
    {
        return $this->postJson('/api/admin/ledger-entries', [
            'kind' => $kind, 'title' => "$category $date", 'category_id' => $this->cat($kind, $category), 'amount' => $amount,
            'entry_date' => $date, 'payment_type' => $type, ...$extra,
        ])->assertOk()->json('entry');
    }

    public function test_requires_login(): void
    {
        $this->getJson('/api/admin/reports/expenses?month=2026-12')->assertUnauthorized();
        $this->postJson('/api/admin/ledger-entries', [])->assertUnauthorized();
    }

    public function test_default_categories_are_listed_in_order(): void
    {
        $this->signIn();
        $res = $this->getJson('/api/admin/reports/expenses?month=2026-12')->assertOk();

        $this->assertSame(['Tournament Income', 'Merchandise Sales', 'Sponsorship', 'Equipment Rental', 'Events & Bookings', 'Other Income'],
            array_column($res->json('categories.income'), 'name'));
        $this->assertCount(11, $res->json('categories.expense'));
        $this->assertSame('Shop Rent', $res->json('categories.expense.0.name'));
        $this->assertNull($res->json('margin'));
        $this->assertSame(0, $res->json('net.total'));
    }

    public function test_month_totals_net_profit_and_margin(): void
    {
        $this->signIn();
        $this->invoice('2026-12-26 18:00', 194, 'cash');
        $this->invoice('2026-12-27 12:00', 180, 'upi');
        $this->invoice('2026-11-30 23:00', 999, 'cash'); // last month, shop time
        $this->entry('income', 'Sponsorship', 126, '2026-12-05', 'online');
        $this->entry('expense', 'Shop Rent', 200, '2026-12-01', 'split', ['cash_amount' => 150, 'online_amount' => 50]);
        $this->entry('expense', 'Electricity Bill', 75, '2027-01-01');

        $res = $this->getJson('/api/admin/reports/expenses?month=2026-12')->assertOk();

        $this->assertEquals(['total' => 374, 'cash' => 194, 'online' => 180], $res->json('revenue'));
        $this->assertEquals(['total' => 126, 'cash' => 0, 'online' => 126, 'count' => 1], $res->json('income'));
        $this->assertEquals(['total' => 200, 'cash' => 150, 'online' => 50, 'count' => 1], $res->json('expenses'));
        $this->assertEquals(['total' => 300, 'cash' => 44, 'online' => 256], $res->json('net'));
        $this->assertEquals(60.0, $res->json('margin'));
        $this->assertCount(2, $res->json('entries'));
        $this->assertSame('Sponsorship', $res->json('entries.0.category'));
    }

    public function test_entry_is_validated(): void
    {
        $this->signIn();
        $this->postJson('/api/admin/ledger-entries', ['kind' => 'income'])
            ->assertUnprocessable()->assertJsonValidationErrors(['title', 'category_id', 'amount', 'entry_date', 'payment_type']);

        // An expense category cannot hold income.
        $this->postJson('/api/admin/ledger-entries', [
            'kind' => 'income', 'title' => 'x', 'category_id' => $this->cat('expense', 'Shop Rent'), 'amount' => 10,
            'entry_date' => '2026-12-27', 'payment_type' => 'cash',
        ])->assertUnprocessable()->assertJsonValidationErrors(['category_id']);

        // A split must add up.
        $this->postJson('/api/admin/ledger-entries', [
            'kind' => 'expense', 'title' => 'x', 'category_id' => $this->cat('expense', 'Shop Rent'), 'amount' => 100,
            'entry_date' => '2026-12-27', 'payment_type' => 'split', 'cash_amount' => 60, 'online_amount' => 30,
        ])->assertUnprocessable()->assertJsonValidationErrors(['online_amount']);
        $this->assertSame(0, LedgerEntry::count());
    }

    public function test_cash_and_online_fill_their_own_part(): void
    {
        $this->signIn();
        $cash = $this->entry('expense', 'Other', 40, '2026-12-27', 'cash', ['cash_amount' => 5]);
        $this->assertEquals([40, 0], [$cash['cash_amount'], $cash['online_amount']]);
        $online = $this->entry('expense', 'Other', 40, '2026-12-27', 'online');
        $this->assertEquals([0, 40], [$online['cash_amount'], $online['online_amount']]);
    }

    public function test_update_and_delete(): void
    {
        $this->signIn();
        $e = $this->entry('income', 'Sponsorship', 100, '2026-12-05');

        $this->putJson("/api/admin/ledger-entries/{$e['id']}", [
            'title' => 'Energy drink sponsor', 'category_id' => $this->cat('income', 'Events & Bookings'), 'amount' => 150,
            'entry_date' => '2026-12-06', 'payment_type' => 'online', 'notes' => '  Paid by bank ',
        ])->assertOk()->assertJsonPath('entry.title', 'Energy drink sponsor')->assertJsonPath('entry.category', 'Events & Bookings')
            ->assertJsonPath('entry.notes', 'Paid by bank')->assertJsonPath('entry.kind', 'income');

        $this->deleteJson("/api/admin/ledger-entries/{$e['id']}")->assertNoContent();
        $this->assertSame(0, LedgerEntry::count());
    }

    public function test_add_category_at_run_time(): void
    {
        $this->signIn();
        $this->postJson('/api/admin/ledger-categories', ['kind' => 'income', 'name' => '  PS5 Party Booking '])
            ->assertOk()->assertJsonPath('category.name', 'PS5 Party Booking')
            ->assertJsonPath('categories.income.6.name', 'PS5 Party Booking');

        $this->postJson('/api/admin/ledger-categories', ['kind' => 'income', 'name' => 'PS5 Party Booking'])
            ->assertUnprocessable()->assertJsonValidationErrors(['name']);
        // The same name is fine for the other kind.
        $this->postJson('/api/admin/ledger-categories', ['kind' => 'expense', 'name' => 'PS5 Party Booking'])->assertOk();
        $this->postJson('/api/admin/ledger-categories', ['kind' => 'income', 'name' => ' '])
            ->assertUnprocessable()->assertJsonValidationErrors(['name']);
    }

    public function test_bad_month_is_rejected(): void
    {
        $this->signIn();
        $this->getJson('/api/admin/reports/expenses?month=2026-13')->assertUnprocessable();
        $this->getJson('/api/admin/reports/expenses')->assertUnprocessable();
    }
}
