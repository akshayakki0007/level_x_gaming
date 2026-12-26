<?php

namespace Tests\Feature;

use App\Models\GameType;
use App\Models\Resource;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RateCardApiTest extends TestCase
{
    use RefreshDatabase;

    private function signIn(): void
    {
        Sanctum::actingAs(User::factory()->create(), ['admin']);
    }

    private function type(string $slug): GameType
    {
        return GameType::where('slug', $slug)->firstOrFail();
    }

    private function station(string $name, string $slug, int $order = 0): void
    {
        Resource::create(['name' => $name, 'game_type_id' => $this->type($slug)->id, 'sort_order' => $order]);
    }

    /** Every day gets the same prices for players 1..n. */
    private function week(array $prices): array
    {
        $rows = [];
        foreach (range(1, 7) as $day) {
            foreach ($prices as $i => $price) {
                $rows[] = ['day' => $day, 'players' => $i + 1, 'price' => $price];
            }
        }

        return $rows;
    }

    private function payload(array $overrides = []): array
    {
        return array_merge([
            'billing_interval_min' => 60,
            'max_players' => 2,
            'prices' => $this->week([120, 200]),
            'accessories' => [],
            'happy_hours' => ['is_enabled' => false, 'starts_at' => '10:00', 'ends_at' => '16:00', 'days' => [], 'prices' => []],
        ], $overrides);
    }

    private function save(string $slug, array $overrides = [])
    {
        return $this->putJson('/api/admin/rate-card/'.$this->type($slug)->id, $this->payload($overrides));
    }

    private function dayPrices(string $slug, int $day): array
    {
        return $this->type($slug)->rates()->where('day', $day)->orderBy('players')->pluck('price')->all();
    }

    public function test_guests_get_401(): void
    {
        $this->getJson('/api/admin/rate-card')->assertStatus(401);
        $this->putJson('/api/admin/rate-card/1', [])->assertStatus(401);
    }

    public function test_the_website_prices_are_seeded_for_every_day(): void
    {
        foreach (range(1, 7) as $day) {
            $this->assertSame(['150.00', '250.00', '400.00', '500.00'], $this->dayPrices('ps5', $day));
            $this->assertSame(['100.00', '200.00', '350.00', '450.00'], $this->dayPrices('ps4', $day));
            $this->assertSame(['120.00'], $this->dayPrices('steering-wheel', $day));
        }
        $this->assertSame(4, $this->type('ps5')->max_players);
        $this->assertSame(0, $this->type('pc')->rates()->count());
    }

    public function test_lists_only_game_types_that_have_stations_with_everything_the_card_needs(): void
    {
        $this->signIn();
        $this->station('Sim', 'steering-wheel', 2);
        $this->station('PS5 2', 'ps5', 3);
        $this->station('PS5 1', 'ps5', 1);

        $res = $this->getJson('/api/admin/rate-card')->assertOk();

        $this->assertSame(['ps5', 'steering-wheel'], array_column($res->json('types'), 'slug'));
        $ps5 = $res->json('types.0');
        $this->assertSame(['PS5 1', 'PS5 2'], array_column($ps5['resources'], 'name'));
        $this->assertCount(28, $ps5['prices']);
        $this->assertSame(['day' => 1, 'players' => 1, 'price' => 150], $ps5['prices'][0]);
        $this->assertSame([], $ps5['accessories']);
        $this->assertSame(['is_enabled' => false, 'starts_at' => '10:00', 'ends_at' => '16:00', 'days' => [], 'prices' => []], $ps5['happy_hours']);
    }

    public function test_lists_nothing_when_there_are_no_stations(): void
    {
        $this->signIn();
        $this->assertSame([], $this->getJson('/api/admin/rate-card')->json('types'));
    }

    public function test_save_stores_day_prices_per_day_and_the_name_cannot_change(): void
    {
        $this->signIn();
        // Weekend (Sat = 6, Sun = 7) costs ₹20 more.
        $prices = array_map(fn ($p) => $p['day'] >= 6 ? [...$p, 'price' => $p['price'] + 20] : $p, $this->week([100, 180]));

        $this->save('ps5', ['name' => 'Hacked', 'billing_interval_min' => 30, 'prices' => $prices])
            ->assertOk()
            ->assertJsonPath('type.name', 'PlayStation (PS5)')
            ->assertJsonPath('type.billing_interval_min', 30)
            ->assertJsonPath('type.max_players', 2);

        $this->assertSame(['100.00', '180.00'], $this->dayPrices('ps5', 1));
        $this->assertSame(['120.00', '200.00'], $this->dayPrices('ps5', 7));
        $this->assertSame('PlayStation (PS5)', $this->type('ps5')->name);
    }

    public function test_blank_cells_are_left_without_a_price(): void
    {
        $this->signIn();
        $this->save('ps5', ['prices' => [['day' => 1, 'players' => 2, 'price' => 50]]])->assertOk();
        $this->assertSame(1, $this->type('ps5')->rates()->count());
    }

    public function test_accessories_are_replaced_on_save(): void
    {
        $this->signIn();
        $this->save('ps5', ['accessories' => [
            ['name' => 'Controller', 'billing' => 'fixed', 'price' => 10],
            ['name' => 'VR headset', 'billing' => 'per_interval', 'price' => 49.5],
        ]])->assertOk()->assertJsonPath('type.accessories.1.name', 'VR headset');

        $this->save('ps5', ['accessories' => [['name' => 'Controller', 'billing' => 'fixed', 'price' => 15]]])
            ->assertOk()
            ->assertJsonPath('type.accessories', [['id' => $this->type('ps5')->accessories()->value('id'), 'name' => 'Controller', 'billing' => 'fixed', 'price' => 15]]);
    }

    public function test_happy_hours_are_saved_with_their_own_prices(): void
    {
        $this->signIn();
        $res = $this->save('ps5', ['happy_hours' => [
            'is_enabled' => true, 'starts_at' => '12:00', 'ends_at' => '17:00', 'days' => [5, 1, 2],
            'prices' => [['day' => 1, 'players' => 1, 'price' => 60], ['day' => 2, 'players' => 2, 'price' => 90]],
        ]])->assertOk();

        $res->assertJsonPath('type.happy_hours.is_enabled', true)
            ->assertJsonPath('type.happy_hours.starts_at', '12:00')
            ->assertJsonPath('type.happy_hours.days', [1, 2, 5])
            ->assertJsonPath('type.happy_hours.prices', [['day' => 1, 'players' => 1, 'price' => 60], ['day' => 2, 'players' => 2, 'price' => 90]]);

        // Turning it off keeps the settings for next time.
        $this->save('ps5', ['happy_hours' => [
            'is_enabled' => false, 'starts_at' => '12:00', 'ends_at' => '17:00', 'days' => [1, 2, 5],
            'prices' => [['day' => 1, 'players' => 1, 'price' => 60]],
        ]])->assertOk()->assertJsonPath('type.happy_hours.is_enabled', false)->assertJsonPath('type.happy_hours.days', [1, 2, 5]);
    }

    public function test_save_validation(): void
    {
        $this->signIn();
        $this->save('ps5', ['billing_interval_min' => 0])->assertStatus(422)->assertJsonValidationErrors('billing_interval_min');
        $this->save('ps5', ['max_players' => 11])->assertStatus(422)->assertJsonValidationErrors('max_players');
        $this->save('ps5', ['prices' => [['day' => 8, 'players' => 1, 'price' => 10]]])->assertStatus(422)->assertJsonValidationErrors('prices.0.day');
        $this->save('ps5', ['prices' => [['day' => 1, 'players' => 3, 'price' => 10]]])->assertStatus(422)->assertJsonValidationErrors('prices.0.players');
        $this->save('ps5', ['prices' => [['day' => 1, 'players' => 1, 'price' => -1]]])->assertStatus(422)->assertJsonValidationErrors('prices.0.price');
        $this->save('ps5', ['prices' => [['day' => 1, 'players' => 1, 'price' => 1], ['day' => 1, 'players' => 1, 'price' => 2]]])->assertStatus(422)->assertJsonValidationErrors('prices');
        $this->save('ps5', ['accessories' => [['name' => ' ', 'billing' => 'fixed', 'price' => 1]]])->assertStatus(422)->assertJsonValidationErrors('accessories.0.name');
        $this->save('ps5', ['accessories' => [['name' => 'X', 'billing' => 'hourly', 'price' => 1]]])->assertStatus(422)->assertJsonValidationErrors('accessories.0.billing');

        $hh = ['is_enabled' => true, 'starts_at' => '10:00', 'ends_at' => '16:00', 'days' => [1], 'prices' => []];
        $this->save('ps5', ['happy_hours' => [...$hh, 'ends_at' => '09:00']])->assertStatus(422)->assertJsonValidationErrors('happy_hours.ends_at');
        $this->save('ps5', ['happy_hours' => [...$hh, 'starts_at' => '25:00']])->assertStatus(422)->assertJsonValidationErrors('happy_hours.starts_at');
        $this->save('ps5', ['happy_hours' => [...$hh, 'days' => []]])->assertStatus(422)->assertJsonValidationErrors('happy_hours.days');
        $this->save('ps5', ['happy_hours' => [...$hh, 'prices' => [['day' => 3, 'players' => 1, 'price' => 5]]]])->assertStatus(422)->assertJsonValidationErrors('happy_hours.prices.0.day');

        $this->assertSame(28, $this->type('ps5')->rates()->count());
    }

    public function test_clear_prices_removes_that_types_day_and_happy_hour_prices_only(): void
    {
        $this->signIn();
        $this->save('ps5', [
            'accessories' => [['name' => 'Controller', 'billing' => 'fixed', 'price' => 10]],
            'happy_hours' => ['is_enabled' => true, 'starts_at' => '10:00', 'ends_at' => '16:00', 'days' => [1], 'prices' => [['day' => 1, 'players' => 1, 'price' => 5]]],
        ]);

        $this->deleteJson('/api/admin/rate-card/'.$this->type('ps5')->id.'/prices')->assertNoContent();

        $this->assertSame(0, $this->type('ps5')->rates()->count());
        $this->assertSame(0, $this->type('ps5')->happyHourRates()->count());
        $this->assertSame(1, $this->type('ps5')->accessories()->count());
        $this->assertSame(28, $this->type('ps4')->rates()->count());
    }
}
