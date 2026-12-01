<?php

namespace App\Support;

use App\Models\AgencyMember;
use App\Models\Brand;
use App\Models\Connection;
use App\Models\SocialAccount;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

/**
 * Which brands a request may see. The second layer of agency access, after
 * App\Http\Middleware\AgencyActor has made Auth::user() the workspace owner.
 *
 * The SPA's brand switcher sends `X-Brand-Id`:
 *
 *  - owner / agency admin / anyone outside an agency
 *        no header   unrestricted (All brands)
 *        header      that brand only (404 if it isn't the owner's)
 *  - agency staff / client
 *        no header   every brand they are assigned (none assigned: nothing)
 *        header      that brand, which must be one of theirs (403 if not)
 *
 * A brand is a named group of accounts, so restricting to brands means
 * restricting to their accounts: the brand's social accounts plus the social
 * rows that mirror its legacy connections (and the other way round for the
 * connections list). Posts match on their targets' accounts or their brand_id;
 * a post with only legacy, unpinned targets and no brand_id is visible under
 * "All brands" only.
 */
final class BrandScope
{
    public const HEADER = 'X-Brand-Id';

    private const ATTRIBUTE = 'brand_scope';

    private ?array $socialIds = null;

    private ?array $connectionIds = null;

    /**
     * @param  list<int>|null  $brandIds  null = unrestricted
     */
    private function __construct(
        public readonly User $owner,
        private readonly ?array $brandIds,
        private readonly ?int $currentBrandId,
    ) {}

    /** The scope of this request (memoised on it). */
    public static function for(?Request $request = null): self
    {
        $request ??= request();

        if ($request->attributes->has(self::ATTRIBUTE)) {
            return $request->attributes->get(self::ATTRIBUTE);
        }

        $scope = self::resolve($request);
        $request->attributes->set(self::ATTRIBUTE, $scope);

        return $scope;
    }

    /** Make $scope the scope of $request (reports run page endpoints in a job). */
    public static function bind(Request $request, self $scope): void
    {
        $request->attributes->set(self::ATTRIBUTE, $scope);
    }

    /** For jobs and commands: one brand of this owner, or all of them (null). */
    public static function forBrand(User $owner, ?int $brandId): self
    {
        return new self($owner, $brandId === null ? null : [$brandId], $brandId);
    }

    private static function resolve(Request $request): self
    {
        /** @var User $owner */
        $owner = Auth::user();
        $header = $request->header(self::HEADER);
        $requested = is_numeric($header) ? (int) $header : null;
        $role = AgencyContext::isMember($request) ? AgencyContext::role($request) : null;

        if (in_array($role, [AgencyMember::ROLE_STAFF, AgencyMember::ROLE_CLIENT], true)) {
            $assigned = AgencyContext::actor($request)->agencyMembership
                ->brands()->pluck('brands.id')->map(fn ($id) => (int) $id)->all();

            if ($requested !== null) {
                if (! in_array($requested, $assigned, true)) {
                    self::refuse(403, 'You don’t have access to this brand.');
                }

                return new self($owner, [$requested], $requested);
            }

            return new self($owner, $assigned, count($assigned) === 1 ? $assigned[0] : null);
        }

        if ($requested === null) {
            return new self($owner, null, null);
        }

        if (! Brand::where('user_id', $owner->id)->whereKey($requested)->exists()) {
            self::refuse(404, 'Brand not found.');
        }

        return new self($owner, [$requested], $requested);
    }

    private static function refuse(int $status, string $message): never
    {
        throw new HttpResponseException(response()->json([
            'success' => false,
            'code' => 'brand_forbidden',
            'message' => $message,
        ], $status));
    }

    public function restricted(): bool
    {
        return $this->brandIds !== null;
    }

    /** @return list<int> the brands in scope (empty when unrestricted — check restricted()) */
    public function brandIds(): array
    {
        return $this->brandIds ?? [];
    }

    /** The one brand being worked in, to file new posts, offers and media under. */
    public function currentBrandId(): ?int
    {
        return $this->currentBrandId;
    }

    /** @return list<int> */
    public function socialAccountIds(): array
    {
        if ($this->socialIds !== null) {
            return $this->socialIds;
        }

        $direct = DB::table('brand_accounts')->whereIn('brand_id', $this->brandIds())
            ->whereNotNull('social_account_id')->pluck('social_account_id');

        $mirrored = SocialAccount::query()
            ->where('social_accounts.user_id', $this->owner->id)
            ->join('connections', function ($join) {
                $join->on('connections.user_id', '=', 'social_accounts.user_id')
                    ->on('connections.provider', '=', 'social_accounts.platform')
                    ->on('connections.account_id', '=', 'social_accounts.platform_account_id');
            })
            ->whereIn('connections.id', DB::table('brand_accounts')->whereIn('brand_id', $this->brandIds())
                ->whereNotNull('connection_id')->select('connection_id'))
            ->pluck('social_accounts.id');

        return $this->socialIds = $direct->merge($mirrored)->map(fn ($id) => (int) $id)->unique()->values()->all();
    }

    /** @return list<int> */
    public function connectionIds(): array
    {
        if ($this->connectionIds !== null) {
            return $this->connectionIds;
        }

        $direct = DB::table('brand_accounts')->whereIn('brand_id', $this->brandIds())
            ->whereNotNull('connection_id')->pluck('connection_id');

        $mirrored = Connection::query()
            ->where('connections.user_id', $this->owner->id)
            ->join('social_accounts', function ($join) {
                $join->on('social_accounts.user_id', '=', 'connections.user_id')
                    ->on('social_accounts.platform', '=', 'connections.provider')
                    ->on('social_accounts.platform_account_id', '=', 'connections.account_id');
            })
            ->whereIn('social_accounts.id', DB::table('brand_accounts')->whereIn('brand_id', $this->brandIds())
                ->whereNotNull('social_account_id')->select('social_account_id'))
            ->pluck('connections.id');

        return $this->connectionIds = $direct->merge($mirrored)->map(fn ($id) => (int) $id)->unique()->values()->all();
    }

    /** YouTube channel ids (channels.youtube_channel_id) of the brands' accounts. */
    public function youtubeChannelIds(): array
    {
        $social = SocialAccount::whereIn('id', $this->socialAccountIds())->where('platform', 'youtube')->pluck('platform_account_id');
        $legacy = Connection::whereIn('id', $this->connectionIds())->where('provider', 'youtube')->pluck('account_id');

        return $social->merge($legacy)->filter()->map(fn ($id) => (string) $id)->unique()->values()->all();
    }

    /** Narrow a query of posts (or anything with `targets` + `brand_id`) to the scope. */
    public function applyToPosts(Builder $query): Builder
    {
        if (! $this->restricted()) {
            return $query;
        }

        $accounts = $this->socialAccountIds();
        $brands = $this->brandIds();

        return $query->where(fn (Builder $q) => $q
            ->whereHas('targets', fn (Builder $t) => $t->whereIn('social_account_id', $accounts))
            ->orWhereIn($q->qualifyColumn('brand_id'), $brands));
    }

    /** Narrow a query keyed by social_account_id (social accounts, boosts, snapshots). */
    public function applyToSocialAccounts(Builder $query, string $column = 'id'): Builder
    {
        return $this->restricted() ? $query->whereIn($query->qualifyColumn($column), $this->socialAccountIds()) : $query;
    }

    /** May a post in this scope target this account? */
    public function allowsSocialAccount(?int $socialAccountId): bool
    {
        return ! $this->restricted() || ($socialAccountId !== null && in_array($socialAccountId, $this->socialAccountIds(), true));
    }
}
