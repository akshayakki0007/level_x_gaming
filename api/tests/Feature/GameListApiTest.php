<?php

namespace Tests\Feature;

use App\Models\Game;
use App\Models\GameType;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class GameListApiTest extends TestCase
{
    use RefreshDatabase;

    private function signIn(): void
    {
        Sanctum::actingAs(User::factory()->create(), ['admin']);
    }

    private function type(string $slug): int
    {
        return GameType::where('slug', $slug)->value('id');
    }

    public function test_starts_with_the_websites_list(): void
    {
        $this->assertSame(14, Game::where('game_type_id', $this->type('ps4'))->count());
        $this->assertSame(14, Game::where('game_type_id', $this->type('ps5'))->count());
        $this->assertSame(7, Game::where('game_type_id', $this->type('steering-wheel'))->count());
    }

    public function test_public_list_has_visible_games_by_platform_without_login(): void
    {
        Game::where('name', 'GTA V')->where('game_type_id', $this->type('ps4'))->update(['is_visible' => false]);

        $res = $this->getJson('/api/games')->assertOk();

        $this->assertSame(['ps4', 'ps5', 'steering-wheel'], array_column($res->json('platforms'), 'slug')); // PC has no games
        $this->assertSame('PS4', $res->json('platforms.0.tag'));
        $this->assertSame(['FIFA 23', 'Football'], $res->json('platforms.0.games.0'));
        $this->assertCount(13, $res->json('platforms.0.games'));
        $this->assertNotContains('GTA V', array_column($res->json('platforms.0.games'), 0));
    }

    public function test_admin_requires_login(): void
    {
        $this->getJson('/api/admin/games')->assertUnauthorized();
        $this->postJson('/api/admin/games', [])->assertUnauthorized();
    }

    public function test_admin_lists_types_and_games(): void
    {
        $this->signIn();
        $res = $this->getJson('/api/admin/games')->assertOk();
        $this->assertSame(['ps4', 'ps5', 'steering-wheel', 'pc'], array_column($res->json('game_types'), 'slug'));
        $this->assertCount(35, $res->json('games'));
        $this->assertTrue($res->json('games.0.visible'));
    }

    public function test_add_edit_hide_and_delete(): void
    {
        $this->signIn();
        $pc = $this->type('pc');
        $id = $this->postJson('/api/admin/games', ['game_type_id' => $pc, 'name' => '  Valorant ', 'genre' => ' '])
            ->assertOk()->assertJsonPath('game.name', 'Valorant')->assertJsonPath('game.genre', null)->assertJsonPath('game.visible', true)
            ->json('game.id');
        $this->assertSame('pc', $this->getJson('/api/games')->json('platforms.3.slug'));

        $this->putJson("/api/admin/games/{$id}", ['game_type_id' => $pc, 'name' => 'Valorant', 'genre' => 'Shooter'])
            ->assertOk()->assertJsonPath('game.genre', 'Shooter');

        $this->patchJson("/api/admin/games/{$id}/visibility", ['visible' => false])->assertOk()->assertJsonPath('game.visible', false);
        $this->assertCount(3, $this->getJson('/api/games')->json('platforms'));

        $this->deleteJson("/api/admin/games/{$id}")->assertNoContent();
        $this->assertNull(Game::find($id));
    }

    public function test_validation_and_duplicates_per_platform(): void
    {
        $this->signIn();
        $this->postJson('/api/admin/games', ['name' => ' '])
            ->assertUnprocessable()->assertJsonValidationErrors(['game_type_id', 'name']);

        $this->postJson('/api/admin/games', ['game_type_id' => $this->type('ps5'), 'name' => 'Tekken 8'])
            ->assertUnprocessable()->assertJsonValidationErrors(['name']);
        // The same game on another platform is fine.
        $this->postJson('/api/admin/games', ['game_type_id' => $this->type('ps4'), 'name' => 'Tekken 8'])->assertOk();
    }
}
