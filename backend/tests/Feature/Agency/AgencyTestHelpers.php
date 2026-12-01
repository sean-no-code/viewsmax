<?php

namespace Tests\Feature\Agency;

use App\Models\AgencyMember;
use App\Models\Brand;
use App\Models\User;

/**
 * Builders shared by the agency tests: an owner on a live agency plan and
 * accepted members with brands.
 */
trait AgencyTestHelpers
{
    protected function agencyOwner(string $status = 'active', array $attributes = []): User
    {
        return User::factory()->withPlan($status, $this->planNamed('agency'))->create($attributes);
    }

    /** An accepted member of the owner's agency, optionally limited to brands. */
    protected function agencyMember(User $owner, string $role = AgencyMember::ROLE_STAFF, array $brands = [], bool $accepted = true): User
    {
        $member = User::factory()->withoutWindow()->create();

        $membership = AgencyMember::create([
            'owner_user_id' => $owner->id,
            'user_id' => $member->id,
            'role' => $role,
            'invited_at' => now(),
            'accepted_at' => $accepted ? now() : null,
        ]);

        $membership->brands()->sync(collect($brands)->map(fn (Brand $b) => $b->id)->all());

        return $member;
    }

    protected function brandFor(User $owner, string $name = 'Acme'): Brand
    {
        return Brand::create(['user_id' => $owner->id, 'name' => $name]);
    }

    /** Request headers for a bearer token of this user (forgets the guard's cached user). */
    protected function as(User $user, array $extra = []): static
    {
        $this->app['auth']->forgetGuards();
        $this->flushHeaders();

        return $this->withHeaders(array_merge([
            'Authorization' => 'Bearer '.$user->createToken('test')->plainTextToken,
            'Accept' => 'application/json',
        ], $extra));
    }
}
