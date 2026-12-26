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

    private function save(string $slug, array $overrides = [])
    {
        return $this->putJson('/api/admin/rate-card/'.$this->type($slug)->id, array_merge([
            'name' => $this->type($slug)->name,
            'billing_interval_min' => 60,
            'max_players' => 2,
            'prices' => [['players' => 1, 'price' => 120], ['players' => 2, 'price' => 200]],
        ], $overrides));
    }

    public function test_guests_get_401(): void
    {
        $this->getJson('/api/admin/rate-card')->assertStatus(401);
        $this->putJson('/api/admin/rate-card/1', [])->assertStatus(401);
    }

    public function test_the_website_prices_are_seeded(): void
    {
        $ps5 = $this->type('ps5');
        $this->assertSame([60, 4], [$ps5->billing_interval_min, $ps5->max_players]);
        $this->assertSame(['150.00', '250.00', '400.00', '500.00'], $ps5->rates()->orderBy('players')->pluck('price')->all());
        $this->assertSame(['100.00', '200.00', '350.00', '450.00'], $this->type('ps4')->rates()->orderBy('players')->pluck('price')->all());
        $this->assertSame(['120.00'], $this->type('steering-wheel')->rates()->pluck('price')->all());
        $this->assertSame(0, $this->type('pc')->rates()->count());
    }

    public function test_lists_only_game_types_that_have_stations_with_their_stations_and_prices(): void
    {
        $this->signIn();
        $this->station('Sim', 'steering-wheel', 2);
        $this->station('PS5 2', 'ps5', 3);
        $this->station('PS5 1', 'ps5', 1);

        $res = $this->getJson('/api/admin/rate-card')->assertOk();

        $this->assertSame(['ps5', 'steering-wheel'], array_column($res->json('types'), 'slug'));
        $ps5 = $res->json('types.0');
        $this->assertSame(['PS5 1', 'PS5 2'], array_column($ps5['resources'], 'name'));
        $this->assertSame([1, 2, 3, 4], array_column($ps5['prices'], 'players'));
        $this->assertEquals(150, $ps5['prices'][0]['price']);
        $this->assertSame(60, $ps5['billing_interval_min']);
        $this->assertSame(4, $ps5['max_players']);
    }

    public function test_lists_nothing_when_there_are_no_stations(): void
    {
        $this->signIn();
        $this->assertSame([], $this->getJson('/api/admin/rate-card')->json('types'));
    }

    public function test_save_updates_settings_and_replaces_prices(): void
    {
        $this->signIn();
        $res = $this->save('ps5', [
            'name' => 'PS5 Zone', 'billing_interval_min' => 30, 'max_players' => 2,
            'prices' => [['players' => 1, 'price' => 90], ['players' => 2, 'price' => 160.5]],
        ])->assertOk();

        $res->assertJsonPath('type.name', 'PS5 Zone')->assertJsonPath('type.billing_interval_min', 30)->assertJsonPath('type.max_players', 2);
        $this->assertSame(['90.00', '160.50'], $this->type('ps5')->rates()->orderBy('players')->pluck('price')->all());
    }

    public function test_blank_player_counts_are_left_without_a_price(): void
    {
        $this->signIn();
        $this->save('ps5', ['max_players' => 3, 'prices' => [['players' => 1, 'price' => 100], ['players' => 3, 'price' => 250]]])->assertOk();
        $this->assertSame([1, 3], $this->type('ps5')->rates()->orderBy('players')->pluck('players')->all());
    }

    public function test_save_validation(): void
    {
        $this->signIn();
        $this->save('ps5', ['billing_interval_min' => 0])->assertStatus(422)->assertJsonValidationErrors('billing_interval_min');
        $this->save('ps5', ['billing_interval_min' => 1441])->assertStatus(422)->assertJsonValidationErrors('billing_interval_min');
        $this->save('ps5', ['max_players' => 11])->assertStatus(422)->assertJsonValidationErrors('max_players');
        $this->save('ps5', ['name' => ' '])->assertStatus(422)->assertJsonValidationErrors('name');
        $this->save('ps5', ['name' => 'Steering Wheel'])->assertStatus(422)->assertJsonValidationErrors('name');
        $this->save('ps5', ['prices' => [['players' => 3, 'price' => 10]]])->assertStatus(422)->assertJsonValidationErrors('prices.0.players');
        $this->save('ps5', ['prices' => [['players' => 1, 'price' => -1]]])->assertStatus(422)->assertJsonValidationErrors('prices.0.price');
        $this->save('ps5', ['prices' => [['players' => 1, 'price' => 1], ['players' => 1, 'price' => 2]]])->assertStatus(422);
        $this->assertSame(4, $this->type('ps5')->rates()->count());
    }

    public function test_clear_prices_removes_only_that_types_prices(): void
    {
        $this->signIn();
        $this->deleteJson('/api/admin/rate-card/'.$this->type('ps5')->id.'/prices')->assertNoContent();
        $this->assertSame(0, $this->type('ps5')->rates()->count());
        $this->assertSame(4, $this->type('ps4')->rates()->count());
    }
}
