<?php

namespace Tests\Feature;

use App\Models\CreditAdjustment;
use App\Models\Customer;
use App\Models\GameType;
use App\Models\Resource;
use App\Models\User;
use App\Models\WinbackOffer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** Win Back: customers away for a while, WhatsApp offers, and the bonus added when they come back and pay. */
class WinbackApiTest extends TestCase
{
    use RefreshDatabase;

    private const PHONE = '9876543210';

    private Resource $ps5;

    protected function setUp(): void
    {
        parent::setUp();
        config(['app.shop_timezone' => 'Asia/Kolkata']);
        Carbon::setTestNow(Carbon::parse('2026-12-01 12:00:00', 'Asia/Kolkata'));
        Sanctum::actingAs(User::factory()->create(), ['admin']);
        $this->ps5 = Resource::create(['name' => 'PS5 1', 'game_type_id' => GameType::where('slug', 'ps5')->value('id')]);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    /** Play 10 minutes and pay, as Ravi. */
    private function visit(string $phone = self::PHONE, string $name = 'Ravi'): array
    {
        $id = $this->postJson("/api/admin/stations/{$this->ps5->id}/sessions")->assertCreated()->json('station.session.id');
        Carbon::setTestNow(now()->addMinutes(10));
        $this->postJson("/api/admin/sessions/$id/finish")->assertOk();

        return $this->postJson('/api/admin/invoices', [
            'session_ids' => [$id], 'customer_name' => $name, 'customer_phone' => $phone, 'payment_mode' => 'cash',
        ])->assertCreated()->json('invoice');
    }

    private function ravi(): Customer
    {
        return Customer::where('phone', self::PHONE)->firstOrFail();
    }

    private function credits(): int
    {
        return collect($this->getJson('/api/admin/customers')->json('customers'))->firstWhere('phone', self::PHONE)['credits'];
    }

    private function send(Customer $c, int $bonus = 30, int $days = 7): array
    {
        return $this->postJson("/api/admin/winback/{$c->id}/offers", ['bonus_credits' => $bonus, 'valid_days' => $days])->assertCreated()->json('offer');
    }

    public function test_lists_customers_away_long_enough_newest_lapsed_first(): void
    {
        $this->visit(); // Ravi, 1 Dec
        Carbon::setTestNow(Carbon::parse('2026-12-10 12:00:00', 'Asia/Kolkata'));
        $this->visit('9123456789', 'Asha'); // Asha, 10 Dec
        Carbon::setTestNow(Carbon::parse('2026-12-20 12:00:00', 'Asia/Kolkata'));
        $this->visit('9000000000', 'Kiran'); // Kiran, today
        Customer::create(['name' => 'Never came', 'phone' => '9111111111']);

        $res = $this->getJson('/api/admin/winback')->assertOk(); // default: 14 days
        $this->assertSame(14, $res->json('days'));
        $this->assertSame(['Ravi'], collect($res->json('customers'))->pluck('name')->all());
        $this->assertSame(19, $res->json('customers.0.days_away'));
        $this->assertSame(1, $res->json('customers.0.visits'));
        $this->assertSame(10, $res->json('customers.0.credits'));
        $this->assertNull($res->json('customers.0.offer'));

        $res = $this->getJson('/api/admin/winback?days=7')->assertOk();
        $this->assertSame(['Asha', 'Ravi'], collect($res->json('customers'))->pluck('name')->all());
    }

    public function test_settings_have_defaults_and_can_be_changed(): void
    {
        $s = $this->getJson('/api/admin/winback')->json('settings');
        $this->assertSame(['after_days' => 14, 'bonus' => 30, 'valid_days' => 7], collect($s)->only(['after_days', 'bonus', 'valid_days'])->all());
        $this->assertStringContainsString('{name}', $s['message']);

        $this->putJson('/api/admin/winback/settings', ['after_days' => 21, 'bonus' => 50, 'valid_days' => 10, 'message' => ' Hi {name} '])
            ->assertOk()->assertJsonPath('settings.message', 'Hi {name}');
        $this->assertSame(21, $this->getJson('/api/admin/winback')->json('days'));

        $this->putJson('/api/admin/winback/settings', ['after_days' => 0, 'bonus' => 5000, 'valid_days' => 99, 'message' => ''])
            ->assertUnprocessable()->assertJsonValidationErrors(['after_days', 'bonus', 'valid_days', 'message']);
    }

    public function test_sending_records_an_offer_that_lasts_to_the_end_of_the_last_shop_day(): void
    {
        $this->visit();
        Carbon::setTestNow(Carbon::parse('2026-12-20 12:00:00', 'Asia/Kolkata'));

        $offer = $this->send($this->ravi(), 40, 7);
        $this->assertSame(40, $offer['bonus_credits']);
        $this->assertSame(19, $offer['days_away']);
        $this->assertSame('sent', $offer['status']);
        $this->assertSame('2026-12-27T18:29:59Z', $offer['expires_at']); // 27 Dec 23:59:59 in India

        $listed = $this->getJson('/api/admin/winback')->json('customers.0.offer');
        $this->assertSame($offer['id'], $listed['id']);
        $this->assertSame(40, collect($this->getJson('/api/admin/customers')->json('customers'))->first()['winback_offer']['bonus_credits']);
    }

    public function test_sending_again_replaces_the_open_offer(): void
    {
        $this->visit();
        $first = $this->send($this->ravi(), 30);
        $second = $this->send($this->ravi(), 50);

        $this->assertSame(1, WinbackOffer::open()->count());
        $this->assertSame('expired', WinbackOffer::find($first['id'])->status());
        $this->visit();
        $this->assertSame(10 + 10 + 50, $this->credits());
        $this->assertSame('returned', WinbackOffer::find($second['id'])->status());
    }

    public function test_coming_back_and_paying_adds_the_bonus_once(): void
    {
        $this->visit();
        Carbon::setTestNow(Carbon::parse('2026-12-20 12:00:00', 'Asia/Kolkata'));
        $offer = $this->send($this->ravi());
        $this->assertSame(10, $this->credits());

        Carbon::setTestNow(Carbon::parse('2026-12-23 12:00:00', 'Asia/Kolkata'));
        $inv = $this->visit();
        $this->assertSame(10 + 10 + 30, $this->credits());
        $o = WinbackOffer::find($offer['id']);
        $this->assertSame('returned', $o->status());
        $this->assertSame($inv['number'], $o->present()['invoice_number']);
        $this->assertSame("Win-back bonus ({$inv['number']})", CreditAdjustment::first()->note);

        $this->visit(); // the offer is used up
        $this->assertSame(10 + 10 + 30 + 10, $this->credits());

        $stats = $this->getJson('/api/admin/winback')->json('stats');
        $this->assertSame(['sent' => 1, 'returned' => 1, 'bonus_given' => 30], collect($stats)->only(['sent', 'returned', 'bonus_given'])->all());
        $this->assertEquals($inv['total'], $stats['revenue']);
    }

    public function test_no_bonus_after_the_offer_expires(): void
    {
        $this->visit();
        $offer = $this->send($this->ravi(), 30, 2); // to 3 Dec
        Carbon::setTestNow(Carbon::parse('2026-12-04 00:01:00', 'Asia/Kolkata'));
        $this->visit();

        $this->assertSame(20, $this->credits());
        $this->assertSame('expired', WinbackOffer::find($offer['id'])->status());
    }

    public function test_deleting_the_bill_takes_the_bonus_back_and_reopens_the_offer(): void
    {
        $this->visit();
        $this->send($this->ravi());
        $inv = $this->visit();
        $this->assertSame(50, $this->credits());

        $id = \App\Models\Invoice::where('number', $inv['number'])->value('id');
        $this->deleteJson("/api/admin/invoices/$id")->assertNoContent();

        $this->assertSame(10, $this->credits());
        $this->assertSame(0, CreditAdjustment::count());
        $this->assertSame('sent', WinbackOffer::first()->status());
    }

    public function test_moving_the_bill_to_another_customer_takes_the_bonus_back(): void
    {
        $this->visit();
        $this->send($this->ravi());
        $inv = $this->visit();
        $id = \App\Models\Invoice::where('number', $inv['number'])->value('id');

        $this->putJson("/api/admin/invoices/$id", ['customer_name' => 'Asha', 'customer_phone' => '9123456789', 'payment_mode' => 'cash'])->assertOk();

        $this->assertSame(10, $this->credits());
        $this->assertSame('sent', WinbackOffer::first()->status());
    }

    public function test_needs_login(): void
    {
        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', '')->getJson('/api/admin/winback')->assertUnauthorized();
    }
}
