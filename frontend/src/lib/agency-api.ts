import { viewsMaxApi } from "@/lib/api-service";
import type { AgencyBrand, AgencyRole } from "@/lib/access";
import type { Post, PostReviewComment } from "@/lib/api-service";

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

export interface ReviewLink {
  url: string;
  has_password: boolean;
  created_at: string | null;
  last_viewed_at: string | null;
}

export interface AgencyBranding {
  agency_name: string | null;
  accent_color: string;
  logo_url: string | null;
}

/** profile = Profile Performance, posts = Post Performance, revenue = Revenue Growth, youtube = Channel Analytics. */
export type ReportKey = "profile" | "posts" | "revenue" | "youtube";
export const REPORT_KEYS: ReportKey[] = ["profile", "posts", "revenue", "youtube"];

export interface ReportSchedule {
  id: number;
  brand: AgencyBrand | null;
  frequency: "weekly" | "monthly";
  recipients: string[];
  reports: ReportKey[];
  last_sent_at: string | null;
}

export interface ReportScheduleInput {
  brand_id: number | null;
  frequency: "weekly" | "monthly";
  recipients: string[];
  reports: ReportKey[];
}

export interface Assignee {
  id: number;
  name: string;
  role: AgencyRole;
}

export const agencyApi = {
  // ── Review workflow ──
  assignees() {
    return call<Assignee[]>("/api/agency/assignees");
  },
  reviewComments(postId: number) {
    return call<PostReviewComment[]>(`/api/posts/${postId}/review-comments`);
  },
  addReviewComment(postId: number, body: string) {
    return call<PostReviewComment>(`/api/posts/${postId}/review-comments`, { method: "POST", body: { body } });
  },
  deleteReviewComment(postId: number, commentId: number) {
    return call<null>(`/api/posts/${postId}/review-comments/${commentId}`, { method: "DELETE" });
  },
  /** Agency admins: approve, or ask for changes (optionally handing it to someone). */
  reviewPost(postId: number, decision: "approved" | "changes_requested", body?: string, assignedToUserId?: number | null) {
    return call<Post>(`/api/posts/${postId}/review`, {
      method: "POST",
      body: { decision, body: body || undefined, ...(assignedToUserId !== undefined ? { assigned_to_user_id: assignedToUserId } : {}) },
    }, (json) => json as unknown as Post);
  },

  // ── Client review link (per brand) ──
  reviewLink(brandId: number) {
    return call<ReviewLink | null>(`/api/agency/brands/${brandId}/review-link`);
  },
  createReviewLink(brandId: number, password?: string) {
    return call<ReviewLink>(`/api/agency/brands/${brandId}/review-link`, { method: "POST", body: password ? { password } : {} });
  },
  revokeReviewLink(brandId: number) {
    return call<null>(`/api/agency/brands/${brandId}/review-link`, { method: "DELETE" });
  },

  // ── Reports ──
  branding() {
    return call<AgencyBranding>("/api/agency/branding");
  },
  saveBranding(input: { agency_name?: string; accent_color?: string; logo?: File | null }) {
    const form = new FormData();
    if (input.agency_name !== undefined) form.append("agency_name", input.agency_name);
    if (input.accent_color) form.append("accent_color", input.accent_color);
    if (input.logo) form.append("logo", input.logo);
    return call<AgencyBranding>("/api/agency/branding", { method: "POST", body: form });
  },
  deleteLogo() {
    return call<AgencyBranding>("/api/agency/branding/logo", { method: "DELETE" });
  },
  reportSchedules() {
    return call<ReportSchedule[]>("/api/agency/report-schedules");
  },
  saveReportSchedule(id: number | null, input: ReportScheduleInput) {
    return id
      ? call<ReportSchedule>(`/api/agency/report-schedules/${id}`, { method: "PATCH", body: input })
      : call<ReportSchedule>("/api/agency/report-schedules", { method: "POST", body: input });
  },
  deleteReportSchedule(id: number) {
    return call<null>(`/api/agency/report-schedules/${id}`, { method: "DELETE" });
  },
  sendReportNow(id: number) {
    return call<null>(`/api/agency/report-schedules/${id}/send`, { method: "POST" });
  },
  /** The PDF as a blob URL (revoke it when done). */
  async previewReport(input: { brand_id?: number | null; reports?: ReportKey[] }): Promise<AgencyResult<string>> {
    const { ok, status, blob } = await viewsMaxApi.requestBlob("/api/agency/reports/preview", { brand_id: input.brand_id ?? undefined, reports: input.reports });
    return ok && blob ? { success: true, data: URL.createObjectURL(blob) } : { success: false, error: `Couldn't build the preview (${status})` };
  },

  // ── Members ──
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
