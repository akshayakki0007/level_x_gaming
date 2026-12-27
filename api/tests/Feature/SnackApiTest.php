<?php

namespace Tests\Feature;

use App\Models\Snack;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SnackApiTest extends TestCase
{
    use RefreshDatabase;

    private function signIn(): void
    {
        Sanctum::actingAs(User::factory()->create(), ['admin']);
    }

    public function test_requires_login(): void
    {
        $this->getJson('/api/admin/snacks')->assertUnauthorized();
        $this->postJson('/api/admin/snacks', [])->assertUnauthorized();
    }

    public function test_add_and_list_sorted_by_name(): void
    {
        $this->signIn();
        $this->postJson('/api/admin/snacks', ['name' => '  Maggi ', 'sale_price' => 40, 'purchase_price' => 15])
            ->assertOk()->assertJsonPath('snack.name', 'Maggi')->assertJsonPath('snack.purchase_price', 15);
        $this->postJson('/api/admin/snacks', ['name' => 'Coca Cola', 'sale_price' => '20.5', 'purchase_price' => ''])
            ->assertOk()->assertJsonPath('snack.purchase_price', null);

        $this->getJson('/api/admin/snacks')->assertOk()
            ->assertJsonPath('snacks.0.name', 'Coca Cola')->assertJsonPath('snacks.0.sale_price', 20.5)
            ->assertJsonPath('snacks.1.name', 'Maggi');
    }

    public function test_validation(): void
    {
        $this->signIn();
        $this->postJson('/api/admin/snacks', ['name' => ' ', 'sale_price' => -1, 'purchase_price' => 'x'])
            ->assertUnprocessable()->assertJsonValidationErrors(['name', 'sale_price', 'purchase_price']);

        Snack::create(['name' => 'Maggi', 'sale_price' => 40]);
        $this->postJson('/api/admin/snacks', ['name' => 'Maggi', 'sale_price' => 40])
            ->assertUnprocessable()->assertJsonValidationErrors(['name']);
        $this->assertSame(1, Snack::count());
    }

    public function test_update_keeps_its_own_name_and_delete(): void
    {
        $this->signIn();
        $s = Snack::create(['name' => 'Maggi', 'sale_price' => 40, 'purchase_price' => 15]);

        $this->putJson("/api/admin/snacks/{$s->id}", ['name' => 'Maggi', 'sale_price' => 45, 'purchase_price' => null])
            ->assertOk()->assertJsonPath('snack.sale_price', 45)->assertJsonPath('snack.purchase_price', null);

        $this->deleteJson("/api/admin/snacks/{$s->id}")->assertNoContent();
        $this->assertSame(0, Snack::count());
    }
}
