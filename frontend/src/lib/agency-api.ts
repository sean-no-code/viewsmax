import { viewsMaxApi } from "@/lib/api-service";
import type { AgencyBrand, AgencyRole } from "@/lib/access";

/**
 * Agency endpoints (backend App\Http\Controllers\Agency\*). Every call resolves
 * to `{ success, data?, error?, errors? }` and never throws.
 */

export interface AgencyResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  /** Laravel validation errors, keyed by field. */
  errors?: Record<string, string[]>;
}

type Json = { success?: boolean; message?: string; data?: unknown; errors?: Record<string, string[]>; [key: string]: unknown };

async function call<T>(path: string, init?: Parameters<typeof viewsMaxApi.requestJson>[1], pick?: (json: Json) => T): Promise<AgencyResult<T>> {
  const { ok, status, json } = await viewsMaxApi.requestJson<Json>(path, init);
  if (!ok) {
    const firstError = json?.errors ? Object.values(json.errors)[0]?.[0] : undefined;
    return { success: false, error: firstError ?? json?.message ?? (status === 0 ? "Network error" : `Request failed (${status})`), errors: json?.errors };
  }
  return { success: true, data: pick ? pick(json ?? {}) : ((json?.data ?? json) as T) };
}

// ── Members ──────────────────────────────────────────────────────────────

export type MemberStatus = "invited" | "active";

export interface AgencyMemberRow {
  id: number;
  user: { id: number; name: string; email: string };
  role: AgencyRole;
  status: MemberStatus;
  brands: AgencyBrand[];
  invited_at: string | null;
  accepted_at: string | null;
}

export type MemberSort = "name" | "email" | "role" | "status" | "invited_at" | "accepted_at";

export interface MemberQuery {
  name?: string;
  email?: string;
  role?: AgencyRole[];
  status?: MemberStatus[];
  brand_id?: number[];
  invited_from?: string;
  invited_to?: string;
  sort?: MemberSort;
  dir?: "asc" | "desc";
  page?: number;
  per_page?: number;
}

export interface MemberPage {
  rows: AgencyMemberRow[];
  meta: { total: number; page: number; per_page: number; last_page: number };
  owner: { id: number; name: string; email: string };
}

export interface MemberInput {
  name?: string;
  email?: string;
  role?: AgencyRole;
  brand_ids?: number[];
}

export const agencyApi = {
  listMembers(query: MemberQuery) {
    return call<MemberPage>("/api/agency/members", { query: query as Record<string, string | number | (string | number)[]> }, (json) => ({
      rows: (json.data as AgencyMemberRow[]) ?? [],
      meta: json.meta as MemberPage["meta"],
      owner: json.owner as MemberPage["owner"],
    }));
  },
  suggestMembers(field: "name" | "email", q: string) {
    return call<string[]>("/api/agency/members/suggest", { query: { field, q } });
  },
  inviteMember(input: Required<Pick<MemberInput, "name" | "email" | "role">> & MemberInput) {
    return call<AgencyMemberRow>("/api/agency/members", { method: "POST", body: input });
  },
  updateMember(id: number, input: MemberInput) {
    return call<AgencyMemberRow>(`/api/agency/members/${id}`, { method: "PATCH", body: input });
  },
  removeMember(id: number) {
    return call<null>(`/api/agency/members/${id}`, { method: "DELETE" });
  },
  resendInvite(id: number) {
    return call<null>(`/api/agency/members/${id}/resend-invite`, { method: "POST" });
  },
};
