<?php

namespace Tests\Feature;

use App\Models\GameType;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GameTypeSeedTest extends TestCase
{
    use RefreshDatabase;

    private function price(GameType $type, int $minutes, int $players): ?string
    {
        return $type->rates->first(fn ($r) => $r->duration_min === $minutes && $r->players === $players)?->price;
    }

    public function test_migration_creates_the_four_game_types(): void
    {
        $types = GameType::with('rates')->orderBy('sort_order')->get()->keyBy('slug');

        $this->assertSame(['ps4', 'ps5', 'steering-wheel', 'pc'], $types->keys()->all());

        $this->assertCount(12, $types['ps5']->rates);
        $this->assertSame('250.00', $this->price($types['ps5'], 60, 2));
        $this->assertSame('custom', $types['ps5']->pricing_mode);
        $this->assertSame(4, $types['ps5']->max_players);

        $this->assertSame('650.00', $this->price($types['ps4'], 180, 2));

        $this->assertCount(1, $types['steering-wheel']->rates);
        $this->assertSame('120.00', $this->price($types['steering-wheel'], 60, 1));
        $this->assertSame('fixed', $types['steering-wheel']->pricing_mode);

        $this->assertFalse($types['pc']->is_active);
        $this->assertCount(0, $types['pc']->rates);
        $this->assertSame('PC/System Game', $types['pc']->name);

        foreach (['ps4', 'ps5', 'steering-wheel'] as $slug) {
            $this->assertTrue($types[$slug]->is_active, "$slug should be active");
        }
    }
}
