import { viewsMaxApi } from "@/lib/api-service";

/**
 * The media library (backend MediaAssetController): every image and video
 * uploaded, filed under the agency brand being worked in. The X-Brand-Id
 * header narrows it, like every other list.
 */
export interface MediaAsset {
  id: number;
  type: "image" | "video";
  url: string;
  path: string;
  bytes: number;
  brand_id: number | null;
  created_at: string;
}

export interface MediaPage {
  assets: MediaAsset[];
  meta: { total: number; page: number; last_page: number };
}

type Json = { message?: string; data?: unknown; meta?: MediaPage["meta"]; errors?: Record<string, string[]> };

const errorOf = (json: Json | null, status: number) =>
  (json?.errors ? Object.values(json.errors)[0]?.[0] : undefined) ?? json?.message ?? `Request failed (${status})`;

export const mediaApi = {
  async list(params: { type?: "image" | "video"; page?: number }): Promise<{ success: boolean; data?: MediaPage; error?: string }> {
    const { ok, status, json } = await viewsMaxApi.requestJson<Json>("/api/media", { query: { type: params.type, page: params.page } });
    return ok && json
      ? { success: true, data: { assets: (json.data as MediaAsset[]) ?? [], meta: json.meta! } }
      : { success: false, error: errorOf(json, status) };
  },
  async refile(id: number, brandId: number | null): Promise<{ success: boolean; data?: MediaAsset; error?: string }> {
    const { ok, status, json } = await viewsMaxApi.requestJson<Json>(`/api/media/${id}`, { method: "PATCH", body: { brand_id: brandId } });
    return ok ? { success: true, data: json?.data as MediaAsset } : { success: false, error: errorOf(json, status) };
  },
  async remove(id: number): Promise<{ success: boolean; error?: string }> {
    const { ok, status, json } = await viewsMaxApi.requestJson<Json>(`/api/media/${id}`, { method: "DELETE" });
    return ok ? { success: true } : { success: false, error: errorOf(json, status) };
  },
};

export const formatBytes = (n: number) =>
  n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : n >= 1024 ? `${Math.round(n / 1024)} KB` : `${n} B`;
