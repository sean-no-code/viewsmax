<?php

namespace App\Http\Controllers\Agency;

use App\Http\Controllers\Controller;
use App\Models\AgencyMember;
use App\Models\User;
use App\Services\AgencyInvites;
use App\Support\AgencyAccess;
use App\Support\AgencyContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * The agency's Users page: who works in the agency, their role and brands.
 * Agency admins only (agency.admin). The owner is returned beside the list,
 * never in it: they are always an admin and can't be edited or removed.
 */
class AgencyMemberController extends Controller
{
    private const SORTS = ['name', 'email', 'role', 'status', 'invited_at', 'accepted_at'];

    public function __construct(private AgencyInvites $invites) {}

    /**
     * GET /api/agency/members — filters (AND, all optional): name, email
     * (contains), role[], status[] (invited|active), brand_id[], invited_from,
     * invited_to; sort (name|email|role|status|invited_at|accepted_at) + dir;
     * page, per_page (max 100).
     */
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['nullable', 'string', 'max:255'],
            'email' => ['nullable', 'string', 'max:255'],
            'role' => ['nullable', 'array'],
            'role.*' => [Rule::in(AgencyMember::ROLES)],
            'status' => ['nullable', 'array'],
            'status.*' => [Rule::in(['invited', 'active'])],
            'brand_id' => ['nullable', 'array'],
            'brand_id.*' => ['integer'],
            'invited_from' => ['nullable', 'date'],
            'invited_to' => ['nullable', 'date'],
            'sort' => ['nullable', Rule::in(self::SORTS)],
            'dir' => ['nullable', Rule::in(['asc', 'desc'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $owner = $this->owner($request);
        $query = $this->members($owner)
            ->join('users', 'users.id', '=', 'agency_members.user_id')
            ->select('agency_members.*')
            ->with(['user', 'brands']);

        if ($name = $data['name'] ?? null) {
            $query->where('users.name', 'like', '%'.$name.'%');
        }
        if ($email = $data['email'] ?? null) {
            $query->where('users.email', 'like', '%'.strtolower($email).'%');
        }
        if ($roles = $data['role'] ?? null) {
            $query->whereIn('agency_members.role', $roles);
        }
        if (($statuses = $data['status'] ?? null) && count($statuses) === 1) {
            $statuses[0] === 'active'
                ? $query->whereNotNull('agency_members.accepted_at')
                : $query->whereNull('agency_members.accepted_at');
        }
        if ($brandIds = $data['brand_id'] ?? null) {
            $query->whereHas('brands', fn (Builder $b) => $b->whereIn('brands.id', $brandIds));
        }
        if ($from = $data['invited_from'] ?? null) {
            $query->where('agency_members.invited_at', '>=', \Illuminate\Support\Carbon::parse($from)->startOfDay());
        }
        if ($to = $data['invited_to'] ?? null) {
            $query->where('agency_members.invited_at', '<=', \Illuminate\Support\Carbon::parse($to)->endOfDay());
        }

        $dir = $data['dir'] ?? 'asc';
        match ($data['sort'] ?? 'name') {
            'name' => $query->orderBy('users.name', $dir),
            'email' => $query->orderBy('users.email', $dir),
            'role' => $query->orderBy('agency_members.role', $dir),
            // Invited (no accepted_at) before active when ascending.
            'status' => $query->orderByRaw('agency_members.accepted_at IS NOT NULL '.$dir),
            'invited_at' => $query->orderBy('agency_members.invited_at', $dir),
            'accepted_at' => $query->orderBy('agency_members.accepted_at', $dir),
        };
        $query->orderBy('agency_members.id');

        $page = $query->paginate($data['per_page'] ?? 25);

        return response()->json([
            'success' => true,
            'data' => collect($page->items())->map(fn (AgencyMember $m) => $this->present($m))->all(),
            'meta' => [
                'total' => $page->total(),
                'page' => $page->currentPage(),
                'per_page' => $page->perPage(),
                'last_page' => $page->lastPage(),
            ],
            'owner' => ['id' => $owner->id, 'name' => $owner->name, 'email' => $owner->email],
        ]);
    }

    /** GET /api/agency/members/suggest?field=name|email&q= — typeahead values for the filters. */
    public function suggest(Request $request): JsonResponse
    {
        $data = $request->validate([
            'field' => ['required', Rule::in(['name', 'email'])],
            'q' => ['nullable', 'string', 'max:255'],
        ]);

        $values = $this->members($this->owner($request))
            ->join('users', 'users.id', '=', 'agency_members.user_id')
            ->when($data['q'] ?? null, fn ($q, $term) => $q->where('users.'.$data['field'], 'like', '%'.$term.'%'))
            ->orderBy('users.'.$data['field'])
            ->limit(10)
            ->distinct()
            ->pluck('users.'.$data['field']);

        return response()->json(['success' => true, 'data' => $values->values()->all()]);
    }

    /**
     * GET /api/agency/assignees — who a post can be assigned to for review:
     * the owner and every member who has joined. Open to every agency role
     * (staff pick their reviewer).
     */
    public function assignees(Request $request): JsonResponse
    {
        $actor = AgencyContext::actor($request);
        if (AgencyAccess::roleOf($actor) === null) {
            return response()->json(['success' => false, 'message' => 'Not in an agency.'], 403);
        }

        $owner = $this->owner($request);
        $members = $this->members($owner)->accepted()->with('user:id,name,email')->get()
            ->map(fn (AgencyMember $m) => ['id' => $m->user->id, 'name' => $m->user->name ?: $m->user->email, 'role' => $m->role]);

        return response()->json([
            'success' => true,
            'data' => collect([['id' => $owner->id, 'name' => AgencyAccess::displayName($owner), 'role' => AgencyMember::ROLE_ADMIN]])
                ->concat($members)->values()->all(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $owner = $this->owner($request);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255'],
            'role' => ['required', Rule::in(AgencyMember::ROLES)],
            'brand_ids' => ['nullable', 'array'],
            'brand_ids.*' => ['integer', Rule::exists('brands', 'id')->where('user_id', $owner->id)],
        ]);

        $membership = $this->invites->invite($owner, $data);

        return response()->json([
            'success' => true,
            'message' => 'Invite sent',
            'data' => $this->present($membership->load(['user', 'brands'])),
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $owner = $this->owner($request);
        $membership = $this->find($owner, $id);
        $this->refuseSelf($request, $membership);

        $data = $request->validate([
            'role' => ['sometimes', Rule::in(AgencyMember::ROLES)],
            'brand_ids' => ['sometimes', 'array'],
            'brand_ids.*' => ['integer', Rule::exists('brands', 'id')->where('user_id', $owner->id)],
        ]);

        if (isset($data['role'])) {
            $membership->update(['role' => $data['role']]);
        }
        if (array_key_exists('brand_ids', $data)) {
            $membership->brands()->sync($data['brand_ids']);
        }

        return response()->json([
            'success' => true,
            'message' => 'Member updated',
            'data' => $this->present($membership->fresh(['user', 'brands'])),
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $membership = $this->find($this->owner($request), $id);
        $this->refuseSelf($request, $membership);

        $this->invites->remove($membership);

        return response()->json(['success' => true, 'message' => 'Member removed']);
    }

    public function resend(Request $request, int $id): JsonResponse
    {
        $this->invites->resend($this->find($this->owner($request), $id));

        return response()->json(['success' => true, 'message' => 'Invite sent']);
    }

    private function owner(Request $request): User
    {
        return AgencyAccess::workspaceOf(AgencyContext::actor($request));
    }

    private function members(User $owner): Builder
    {
        return AgencyMember::query()->where('agency_members.owner_user_id', $owner->id);
    }

    private function find(User $owner, int $id): AgencyMember
    {
        return $this->members($owner)->with('user')->findOrFail($id);
    }

    private function refuseSelf(Request $request, AgencyMember $membership): void
    {
        if ($membership->user_id === AgencyContext::actor($request)?->id) {
            throw ValidationException::withMessages(['member' => 'You can’t change your own access. Ask another agency admin.']);
        }
    }

    private function present(AgencyMember $m): array
    {
        return [
            'id' => $m->id,
            'user' => ['id' => $m->user->id, 'name' => $m->user->name, 'email' => $m->user->email],
            'role' => $m->role,
            'status' => $m->isAccepted() ? 'active' : 'invited',
            'brands' => $m->brands->sortBy('name')->map(fn ($b) => ['id' => $b->id, 'name' => $b->name])->values()->all(),
            'invited_at' => $m->invited_at?->toIso8601String(),
            'accepted_at' => $m->accepted_at?->toIso8601String(),
        ];
    }
}
