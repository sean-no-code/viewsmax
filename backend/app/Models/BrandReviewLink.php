<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * A brand's no-login review link (see the create migration). The token is
 * "{id}-{hmac}" — recomputable for the agency, unguessable for anyone else.
 */
class BrandReviewLink extends Model
{
    protected $fillable = ['user_id', 'brand_id', 'salt', 'password_hash', 'revoked_at', 'last_viewed_at'];

    protected $hidden = ['salt', 'password_hash'];

    protected function casts(): array
    {
        return ['revoked_at' => 'datetime', 'last_viewed_at' => 'datetime'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function brand(): BelongsTo
    {
        return $this->belongsTo(Brand::class);
    }

    /** A new live link for the brand; any earlier one stops working. */
    public static function issue(Brand $brand, ?string $password): self
    {
        static::where('brand_id', $brand->id)->whereNull('revoked_at')->update(['revoked_at' => now()]);

        return static::create([
            'user_id' => $brand->user_id,
            'brand_id' => $brand->id,
            'salt' => Str::random(40),
            'password_hash' => $password ? Hash::make($password) : null,
        ]);
    }

    public static function live(Brand $brand): ?self
    {
        return static::where('brand_id', $brand->id)->whereNull('revoked_at')->latest('id')->first();
    }

    /** The link row a token names, or null when it names none (revoked rows included). */
    public static function fromToken(string $token): ?self
    {
        if (! preg_match('/^(\d+)-([a-f0-9]{40})$/', $token, $m)) {
            return null;
        }

        $link = static::find((int) $m[1]);

        return $link && hash_equals($link->signature(), $m[2]) ? $link : null;
    }

    public function token(): string
    {
        return $this->id.'-'.$this->signature();
    }

    public function url(): string
    {
        return rtrim((string) config('app.frontend_url'), '/').'/review/'.$this->token();
    }

    public function hasPassword(): bool
    {
        return $this->password_hash !== null;
    }

    public function checkPassword(string $password): bool
    {
        return $this->password_hash !== null && Hash::check($password, $this->password_hash);
    }

    /** What the page sends back after the password: changes when the password does. */
    public function pass(): string
    {
        return hash_hmac('sha256', "brand-review-pass:{$this->id}:{$this->password_hash}", (string) config('app.key'));
    }

    public function acceptsPass(?string $pass): bool
    {
        return ! $this->hasPassword() || ($pass !== null && hash_equals($this->pass(), $pass));
    }

    private function signature(): string
    {
        return substr(hash_hmac('sha256', "brand-review-link:{$this->id}:{$this->salt}", (string) config('app.key')), 0, 40);
    }
}
