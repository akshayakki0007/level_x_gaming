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

    private function add(string $name, string $slug = 'ps5', array $extra = [])
    {
        return $this->postJson('/api/admin/resources', ['name' => $name, 'game_type_id' => $this->typeId($slug)] + $extra);
    }

    private function names(): array
    {
        return array_column($this->getJson('/api/admin/resources')->json('resources'), 'name');
    }

    private function id(string $name): int
    {
        return Resource::where('name', $name)->value('id');
    }

    public function test_guests_get_401(): void
    {
        $this->getJson('/api/admin/resources')->assertStatus(401);
        $this->postJson('/api/admin/resources', [])->assertStatus(401);
        $this->putJson('/api/admin/resources/order', [])->assertStatus(401);
        $this->postJson('/api/admin/resources/bulk-delete', [])->assertStatus(401);
    }

    public function test_list_returns_the_four_seeded_types_and_no_resources(): void
    {
        $this->signIn();
        $res = $this->getJson('/api/admin/resources')->assertOk();

        $this->assertSame(['ps4', 'ps5', 'steering-wheel', 'pc'], array_column($res->json('types'), 'slug'));
        $this->assertSame([], $res->json('resources'));
    }

    public function test_adding_one_station_uses_the_typed_name_and_starts_idle(): void
    {
        $this->signIn();
        $res = $this->add('  VIP Station  ', 'ps4')->assertCreated();

        $r = $res->json('resources.0');
        $this->assertSame('VIP Station', $r['name']);
        $this->assertSame('idle', $r['status']);
        $this->assertSame($this->typeId('ps4'), $r['game_type_id']);
        $this->assertCount(1, $res->json('resources'));
    }

    public function test_names_must_be_unique(): void
    {
        $this->signIn();
        $this->add('PS5 1');
        $this->add('PS5 1', 'ps4')->assertStatus(422)->assertJsonValidationErrors('name');
        $this->assertSame(1, Resource::count());
    }

    public function test_names_are_unique_ignoring_upper_and_lower_case(): void
    {
        $this->signIn();
        $this->add('VIP Station');
        $this->add('vip station', 'ps4')->assertStatus(422)->assertJsonPath('errors.name.0', 'A station with this name already exists.');
        $this->add('Seat 1');
        $this->putJson('/api/admin/resources/'.$this->id('Seat 1'), ['name' => 'VIP STATION', 'game_type_id' => $this->typeId('ps5')])
            ->assertStatus(422)->assertJsonValidationErrors('name');
        $this->putJson('/api/admin/resources/'.$this->id('VIP Station'), ['name' => 'vip station', 'game_type_id' => $this->typeId('ps5')])
            ->assertOk()->assertJsonPath('resource.name', 'vip station');
    }

    public function test_each_add_creates_exactly_one_station(): void
    {
        $this->signIn();
        $res = $this->add('PS5', 'ps5', ['quantity' => 3])->assertCreated();
        $this->assertSame(['PS5'], array_column($res->json('resources'), 'name'));
        $this->assertSame(1, Resource::count());
    }

    public function test_new_stations_go_to_the_end_of_the_list(): void
    {
        $this->signIn();
        $this->add('Sim', 'steering-wheel');
        $this->add('PS4', 'ps4');
        $this->add('PS5 1', 'ps5');
        $this->add('PS5 2', 'ps5');

        $this->assertSame(['Sim', 'PS4', 'PS5 1', 'PS5 2'], $this->names());
        $this->assertSame([1, 2, 3, 4], Resource::orderBy('id')->pluck('sort_order')->all());
    }

    public function test_add_validation(): void
    {
        $this->signIn();
        $this->add('   ')->assertStatus(422)->assertJsonValidationErrors('name');
        $this->add(str_repeat('a', 51))->assertStatus(422)->assertJsonValidationErrors('name');
        $this->postJson('/api/admin/resources', ['name' => 'X', 'game_type_id' => 999])
            ->assertStatus(422)->assertJsonValidationErrors('game_type_id');
        $this->assertSame(0, Resource::count());
    }

    public function test_update_changes_only_the_name_and_the_game_type_stays_locked(): void
    {
        $this->signIn();
        $this->add('Seat 1', 'ps5');
        $this->add('Seat 2', 'ps5');

        $this->putJson('/api/admin/resources/'.$this->id('Seat 1'), ['name' => 'VIP', 'game_type_id' => $this->typeId('pc')])
            ->assertOk()
            ->assertJsonPath('resource.name', 'VIP')
            ->assertJsonPath('resource.game_type_id', $this->typeId('ps5'));
        $this->assertSame($this->typeId('ps5'), Resource::where('name', 'VIP')->value('game_type_id'));

        $this->putJson('/api/admin/resources/'.$this->id('VIP'), ['name' => 'Seat 2'])
            ->assertStatus(422)->assertJsonValidationErrors('name');
        $this->putJson('/api/admin/resources/'.$this->id('VIP'), ['name' => 'VIP 2'])
            ->assertOk()->assertJsonPath('resource.name', 'VIP 2');
    }

    public function test_reorder_saves_the_new_order(): void
    {
        $this->signIn();
        $this->add('A');
        $this->add('B');
        $this->add('C');

        $this->putJson('/api/admin/resources/order', ['ids' => [$this->id('C'), $this->id('A'), $this->id('B')]])->assertNoContent();
        $this->assertSame(['C', 'A', 'B'], $this->names());
    }

    public function test_reorder_rejects_unknown_ids(): void
    {
        $this->signIn();
        $this->add('A');
        $this->putJson('/api/admin/resources/order', ['ids' => [999]])->assertStatus(422);
    }

    public function test_bulk_delete_removes_only_the_chosen_stations(): void
    {
        $this->signIn();
        $this->add('A');
        $this->add('B');
        $this->add('C');

        $this->postJson('/api/admin/resources/bulk-delete', ['ids' => [$this->id('A'), $this->id('C')]])->assertNoContent();
        $this->assertSame(['B'], $this->names());
        $this->postJson('/api/admin/resources/bulk-delete', ['ids' => []])->assertStatus(422);
    }

    public function test_delete_removes_one_and_unknown_gives_404(): void
    {
        $this->signIn();
        $this->add('A');
        $this->deleteJson('/api/admin/resources/'.$this->id('A'))->assertNoContent();
        $this->assertSame(0, Resource::count());
        $this->deleteJson('/api/admin/resources/999')->assertNotFound();
    }
}
