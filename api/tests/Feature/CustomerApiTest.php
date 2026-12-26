<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\GameType;
use App\Models\Resource;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CustomerApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['app.shop_timezone' => 'Asia/Kolkata']);
        Carbon::setTestNow(Carbon::parse('2026-12-28 18:00:00', 'Asia/Kolkata'));
        Sanctum::actingAs(User::factory()->create(), ['admin']);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function station(): Resource
    {
        return Resource::create(['name' => 'PS5 1', 'game_type_id' => GameType::where('slug', 'ps5')->value('id')]);
    }

    private function begin(Resource $r): int
    {
        return $this->postJson("/api/admin/stations/{$r->id}/sessions")->assertCreated()->json('station.session.id');
    }

    public function test_guests_get_401(): void
    {
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/admin/customers')->assertStatus(401);
        $this->postJson('/api/admin/customers', [])->assertStatus(401);
    }

    public function test_add_edit_and_delete_a_customer(): void
    {
        $id = $this->postJson('/api/admin/customers', ['name' => ' Ravi ', 'phone' => '9876543210'])
            ->assertCreated()
            ->assertJsonPath('customer.name', 'Ravi')
            ->assertJsonPath('customer.credit_limit', null)
            ->assertJsonPath('customer.visits', 0)
            ->json('customer.id');

        $this->postJson('/api/admin/customers', ['name' => 'Other', 'phone' => '9876543210'])->assertStatus(422)->assertJsonValidationErrors('phone');
        $this->postJson('/api/admin/customers', ['name' => 'Other', 'phone' => '98765'])->assertStatus(422);
        $this->postJson('/api/admin/customers', ['name' => '', 'phone' => '9876543211'])->assertStatus(422)->assertJsonValidationErrors('name');

        $this->putJson("/api/admin/customers/$id", ['name' => 'Ravi K', 'phone' => '9876543210', 'credit_limit' => 500])
            ->assertOk()->assertJsonPath('customer.credit_limit', 500);

        $this->deleteJson("/api/admin/customers/$id")->assertNoContent();
        $this->assertSame(0, Customer::count());
    }

    public function test_list_search_stats_and_default_credit(): void
    {
        Customer::create(['name' => 'Ravi', 'phone' => '9876543210']);
        Customer::create(['name' => 'Asha', 'phone' => '9123456789']);
        Customer::create(['name' => 'Old', 'phone' => '9000000000'])->forceFill(['created_at' => now()->subMonths(2)])->save();

        $res = $this->getJson('/api/admin/customers')->assertOk();
        $this->assertSame(['Asha', 'Old', 'Ravi'], array_column($res->json('customers'), 'name'));
        $this->assertSame(['total' => 3, 'new_this_month' => 2], $res->json('stats'));
        $this->assertEquals(0, $res->json('default_credit'));

        $this->assertSame(['Ravi'], array_column($this->getJson('/api/admin/customers?search=ravi')->json('customers'), 'name'));
        $this->assertSame(['Asha'], array_column($this->getJson('/api/admin/customers?search=91234')->json('customers'), 'name'));
        $this->assertCount(1, $this->getJson('/api/admin/customers?limit=1')->json('customers'));

        $this->putJson('/api/admin/customers/default-credit', ['value' => 300])->assertOk()->assertJsonPath('default_credit', 300);
        $this->assertEquals(300, $this->getJson('/api/admin/customers')->json('default_credit'));
    }

    public function test_session_customer_details_create_and_link_the_customer(): void
    {
        $sid = $this->begin($this->station());

        $this->patchJson("/api/admin/sessions/$sid", ['customer_name' => 'test', 'customer_phone' => '8793575629', 'note' => 'Birthday'])
            ->assertOk()
            ->assertJsonPath('station.session.customer_name', 'test')
            ->assertJsonPath('station.session.customer_phone', '8793575629')
            ->assertJsonPath('station.session.note', 'Birthday');
        $customer = Customer::where('phone', '8793575629')->firstOrFail();
        $this->assertSame('test', $customer->name);

        $this->patchJson("/api/admin/sessions/$sid", ['customer_phone' => '123'])->assertStatus(422);

        $this->later(90);
        $this->postJson("/api/admin/sessions/$sid/finish")->assertOk();

        $row = $this->getJson('/api/admin/customers')->json('customers.0');
        $this->assertSame(['visits' => 1, 'played_seconds' => 5400, 'spent' => 300], [
            'visits' => $row['visits'], 'played_seconds' => $row['played_seconds'], 'spent' => $row['spent'],
        ]);
        $history = $this->getJson("/api/admin/customers/{$customer->id}/sessions")->assertOk()->json('sessions');
        $this->assertSame('PS5 1', $history[0]['station']);
        $this->assertEquals(300, $history[0]['amount']);
    }

    public function test_a_known_phone_links_the_existing_customer_and_fills_the_name(): void
    {
        $c = Customer::create(['name' => 'Ravi', 'phone' => '9876543210']);
        $sid = $this->begin($this->station());

        $this->patchJson("/api/admin/sessions/$sid", ['customer_phone' => '9876543210'])
            ->assertOk()
            ->assertJsonPath('station.session.customer_id', $c->id)
            ->assertJsonPath('station.session.customer_name', 'Ravi');
        $this->assertSame(1, Customer::count());
    }

    public function test_a_name_without_a_phone_is_kept_on_the_session_only(): void
    {
        $sid = $this->begin($this->station());

        $this->patchJson("/api/admin/sessions/$sid", ['customer_name' => 'Walk-in'])
            ->assertOk()->assertJsonPath('station.session.customer_id', null);
        $this->assertSame(0, Customer::count());
    }

    private function later(int $minutes): void
    {
        Carbon::setTestNow(now()->addMinutes($minutes));
    }
}
