<?php

namespace App\Support;

use Laravel\Passport\Client;
use Laravel\Passport\ClientRepository;
use Laravel\Passport\Passport;
use Illuminate\Support\Str;

/**
 * Passport's client repository, but an id that can't be a client id is
 * "no such client" instead of a database error. oauth_clients.id is a
 * Postgres uuid column, so looking up client_id=plugin-doctor-probe (an
 * unauthenticated probe of /oauth/authorize) raised SQLSTATE 22P02 and a
 * 500. Returning null lets Passport answer with its usual invalid_client.
 */
class UuidSafeClientRepository extends ClientRepository
{
    public function find(string|int $id): ?Client
    {
        if (Passport::$clientUuids && ! Str::isUuid((string) $id)) {
            return null;
        }

        return parent::find($id);
    }
}
