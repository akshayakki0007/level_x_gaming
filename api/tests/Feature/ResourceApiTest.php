<?php

namespace Tests\Feature;

use App\Models\GameType;
use App\Models\Resource;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ResourceApiTest extends TestCase
{
    use RefreshDatabase;

    private function signIn(): void
    {
        Sanctum::actingAs(User::factory()->create(), ['admin']);
    }

    private function typeId(string $slug): int
    {
        return GameType::where('slug', $slug)->firstOrFail()->id;
    }

    private function add(string $slug, $quantity)
    {
        return $this->postJson('/api/admin/resources', ['game_type_id' => $this->typeId($slug), 'quantity' => $quantity]);
    }

    public function test_guests_get_401(): void
    {
        $this->getJson('/api/admin/resources')->assertStatus(401);
        $this->postJson('/api/admin/resources', [])->assertStatus(401);
    }

    public function test_list_returns_the_four_seeded_types_and_no_resources(): void
    {
        $this->signIn();
        $res = $this->getJson('/api/admin/resources')->assertOk();

        $this->assertSame(['ps4', 'ps5', 'steering-wheel', 'pc'], array_column($res->json('types'), 'slug'));
        $this->assertSame(['PS4', 'PS5', 'Wheel', 'PC'], array_column($res->json('types'), 'short_label'));
        $this->assertSame([], $res->json('resources'));
    }

    public function test_adding_three_ps5_creates_ps5_1_to_3(): void
    {
        $this->signIn();
        $res = $this->add('ps5', 3)->assertCreated();

        $this->assertSame(['PS5-1', 'PS5-2', 'PS5-3'], array_column($res->json('resources'), 'name'));
        $this->assertSame(3, Resource::count());
        $this->assertTrue(Resource::first()->is_active);
    }

    public function test_adding_more_continues_the_numbering(): void
    {
        $this->signIn();
        $this->add('ps5', 3);
        $res = $this->add('ps5', 2)->assertCreated();

        $this->assertSame(['PS5-4', 'PS5-5'], array_column($res->json('resources'), 'name'));
    }

    public function test_numbering_is_per_type(): void
    {
        $this->signIn();
        $this->add('ps5', 2);
        $res = $this->add('steering-wheel', 1)->assertCreated();

        $this->assertSame(['Wheel-1'], array_column($res->json('resources'), 'name'));
    }

    public function test_after_a_delete_new_stations_continue_from_the_highest_number(): void
    {
        $this->signIn();
        $this->add('ps5', 3);
        $this->deleteJson('/api/admin/resources/'.Resource::where('name', 'PS5-2')->value('id'))->assertNoContent();

        $res = $this->add('ps5', 1);
        $this->assertSame(['PS5-4'], array_column($res->json('resources'), 'name'));
        $this->assertSame(['PS5-1', 'PS5-3', 'PS5-4'], Resource::orderBy('number')->pluck('name')->all());
    }

    public function test_list_returns_resources_in_type_then_number_order(): void
    {
        $this->signIn();
        $this->add('pc', 1);
        $this->add('ps4', 2);
        $res = $this->getJson('/api/admin/resources')->assertOk();

        $this->assertSame(['PS4-1', 'PS4-2', 'PC-1'], array_column($res->json('resources'), 'name'));
    }

    public function test_quantity_must_be_a_whole_number_from_1_to_10(): void
    {
        $this->signIn();
        foreach ([0, 11, 2.5, '', null] as $bad) {
            $this->add('ps5', $bad)->assertStatus(422)->assertJsonValidationErrors('quantity');
        }
        $this->assertSame(0, Resource::count());
    }

    public function test_unknown_type_is_rejected(): void
    {
        $this->signIn();
        $this->postJson('/api/admin/resources', ['game_type_id' => 999, 'quantity' => 1])
            ->assertStatus(422)->assertJsonValidationErrors('game_type_id');
    }

    public function test_deleting_an_unknown_resource_gives_404(): void
    {
        $this->signIn();
        $this->deleteJson('/api/admin/resources/999')->assertNotFound();
    }
}
