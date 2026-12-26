<?php

namespace Tests\Feature;

use App\Models\GameType;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class GameTypeApiTest extends TestCase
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

    private function payload(array $overrides = []): array
    {
        return array_merge([
            'name' => 'PlayStation (PS5)',
            'billing_interval_min' => 60,
            'pricing_mode' => 'custom',
            'max_players' => 2,
            'rates' => [
                ['duration_min' => 60, 'players' => 1, 'price' => 100],
                ['duration_min' => 60, 'players' => 2, 'price' => 180],
                ['duration_min' => 120, 'players' => 1, 'price' => 190],
            ],
        ], $overrides);
    }

    public function test_guests_get_401(): void
    {
        $id = $this->type('ps5')->id;

        $this->getJson('/api/admin/game-types')->assertUnauthorized();
        $this->patchJson("/api/admin/game-types/$id/active", ['is_active' => true])->assertUnauthorized();
        $this->putJson("/api/admin/game-types/$id", $this->payload())->assertUnauthorized();
    }

    public function test_index_lists_types_with_rates(): void
    {
        $this->signIn();

        $res = $this->getJson('/api/admin/game-types')->assertOk();

        $res->assertJsonCount(4, 'game_types');
        $res->assertJsonPath('game_types.1.slug', 'ps5');
        $res->assertJsonCount(12, 'game_types.1.rates');
        $res->assertJsonPath('game_types.1.rates.0', ['duration_min' => 60, 'players' => 1, 'price' => '150.00']);
    }

    public function test_set_active_ticks_and_unticks(): void
    {
        $this->signIn();
        $pc = $this->type('pc');

        $this->patchJson("/api/admin/game-types/{$pc->id}/active", ['is_active' => true])
            ->assertOk()->assertJsonPath('game_type.is_active', true);
        $this->assertTrue($pc->fresh()->is_active);

        $this->patchJson("/api/admin/game-types/{$pc->id}/active", ['is_active' => false])->assertOk();
        $this->assertFalse($pc->fresh()->is_active);
    }

    public function test_update_replaces_rates(): void
    {
        $this->signIn();
        $ps5 = $this->type('ps5');

        $this->putJson("/api/admin/game-types/{$ps5->id}", $this->payload(['name' => 'PS5 Zone']))
            ->assertOk()
            ->assertJsonPath('game_type.name', 'PS5 Zone')
            ->assertJsonCount(3, 'game_type.rates');

        $ps5->refresh();
        $this->assertSame('PS5 Zone', $ps5->name);
        $this->assertSame(2, $ps5->max_players);
        $this->assertSame(
            [[60, 1, '100.00'], [60, 2, '180.00'], [120, 1, '190.00']],
            $ps5->rates->map(fn ($r) => [$r->duration_min, $r->players, $r->price])->all(),
        );
    }

    public function test_update_accepts_no_rates(): void
    {
        $this->signIn();
        $pc = $this->type('pc');

        $this->putJson("/api/admin/game-types/{$pc->id}", $this->payload(['rates' => []]))->assertOk();
        $this->assertCount(0, $pc->rates);
    }

    public function test_update_rejects_duplicate_pairs(): void
    {
        $this->signIn();
        $ps5 = $this->type('ps5');

        $this->putJson("/api/admin/game-types/{$ps5->id}", $this->payload(['rates' => [
            ['duration_min' => 60, 'players' => 1, 'price' => 100],
            ['duration_min' => 60, 'players' => 1, 'price' => 120],
        ]]))->assertUnprocessable()->assertJsonValidationErrors('rates');

        $this->assertCount(12, $ps5->fresh()->rates);
    }

    public function test_update_rejects_players_above_max(): void
    {
        $this->signIn();
        $ps5 = $this->type('ps5');

        $this->putJson("/api/admin/game-types/{$ps5->id}", $this->payload([
            'max_players' => 1,
            'rates' => [['duration_min' => 60, 'players' => 2, 'price' => 100]],
        ]))->assertUnprocessable()->assertJsonValidationErrors('rates.0.players');

        $this->assertCount(12, $ps5->fresh()->rates);
    }

    public function test_update_rejects_bad_mode_and_interval(): void
    {
        $this->signIn();
        $id = $this->type('ps5')->id;

        $this->putJson("/api/admin/game-types/$id", $this->payload(['pricing_mode' => 'hourly']))
            ->assertUnprocessable()->assertJsonValidationErrors('pricing_mode');
        $this->putJson("/api/admin/game-types/$id", $this->payload(['billing_interval_min' => 0]))
            ->assertUnprocessable()->assertJsonValidationErrors('billing_interval_min');
        $this->putJson("/api/admin/game-types/$id", $this->payload(['rates' => [['duration_min' => 60, 'players' => 1, 'price' => -5]]]))
            ->assertUnprocessable()->assertJsonValidationErrors('rates.0.price');
    }
}
