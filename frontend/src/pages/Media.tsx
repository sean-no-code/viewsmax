// Media — the media library: every image and video uploaded, for the brand
// being worked in (the header's brand switcher). Agency admins can file an
// item under another brand; anything not used by a post that hasn't gone out
// can be deleted.
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { isAgencyAdmin } from "@/lib/access";
import { formatBytes, mediaApi, type MediaAsset } from "@/lib/media-api";
import { Btn, Icon, SectionHead, Segmented } from "@/components/analytics/primitives";
import { Modal } from "@/components/analytics/Modal";
import { MediaGrid, MediaThumb } from "@/components/media/MediaGrid";

type Filter = "all" | "image" | "video";

export default function Media() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const admin = isAgencyAdmin(user);
  const brands = user?.agency?.brands ?? [];
  const [params, setParams] = useSearchParams();
  const filter = (params.get("type") as Filter) || "all";
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<MediaAsset | null>(null);

  useEffect(() => { setPage(1); }, [filter]);

  useEffect(() => {
    let live = true;
    setLoading(true);
    void mediaApi.list({ type: filter === "all" ? undefined : filter, page }).then((r) => {
      if (!live) return;
      setLoading(false);
      if (!r.success || !r.data) { toast.error(r.error ?? t("media.loadFailed", "Couldn't load the media library.")); return; }
      setAssets((prev) => (page === 1 ? r.data!.assets : [...prev, ...r.data!.assets]));
      setTotal(r.data.meta.total);
      setLastPage(r.data.meta.last_page);
    });
    return () => { live = false; };
  }, [filter, page, t]);

  const refile = async (asset: MediaAsset, value: string) => {
    const res = await mediaApi.refile(asset.id, value ? Number(value) : null);
    if (res.success && res.data) {
      setAssets((list) => list.map((a) => (a.id === asset.id ? res.data! : a)));
      toast.success(t("media.refiled", "Moved."));
    } else toast.error(res.error);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    const res = await mediaApi.remove(deleting.id);
    const gone = deleting;
    setDeleting(null);
    if (res.success) { setAssets((list) => list.filter((a) => a.id !== gone.id)); setTotal((n) => n - 1); toast.success(t("media.deleted", "Deleted.")); }
    else toast.error(res.error);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <SectionHead eyebrow={t("media.eyebrow", "LIBRARY")} title={t("media.title", "Media.")}
        right={<Segmented mono={false} value={filter} onChange={(v) => setParams(v === "all" ? {} : { type: v }, { replace: true })}
          options={[
            { id: "all", label: t("media.filter.all", "All") },
            { id: "image", label: t("media.filter.images", "Images") },
            { id: "video", label: t("media.filter.videos", "Videos") },
          ]} />} />

      {!loading && assets.length === 0 ? (
        <div style={{ background: "var(--paper-0)", border: "1px solid var(--line-1)", borderRadius: 18, padding: 48, textAlign: "center", color: "var(--ink-on-paper-3)", fontSize: 14 }}>
          {filter === "all"
            ? t("media.empty", "No media yet. Images and videos you upload in New Post are kept here.")
            : t("media.emptyFiltered", "No media of this type.")}
        </div>
      ) : (
        <>
          <div style={{ fontSize: 13, color: "var(--ink-on-paper-3)" }}>{t("media.count", { count: total, defaultValue_one: "{{count}} file", defaultValue_other: "{{count}} files" })}</div>
          <MediaGrid assets={assets} size={168} render={(a) => (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <a href={a.url} target="_blank" rel="noopener noreferrer"><MediaThumb asset={a} size={168} /></a>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, color: "var(--ink-on-paper-3)" }}>
                <span>{formatBytes(a.bytes)} · {new Date(a.created_at).toLocaleDateString([], { day: "numeric", month: "short" })}</span>
                <button onClick={() => setDeleting(a)} title={t("media.delete", "Delete")} style={{ background: "none", border: "none", cursor: "pointer", padding: 2 }}>
                  <Icon name="trash-2" size={14} stroke="var(--ink-on-paper-3)" />
                </button>
              </div>
              {admin && brands.length > 0 && (
                <select aria-label={t("media.brand", "Brand")} value={a.brand_id ?? ""} onChange={(e) => void refile(a, e.target.value)}
                  style={{ fontSize: 12, border: "1px solid var(--line-1)", borderRadius: 8, padding: "4px 6px", background: "var(--paper-0)" }}>
                  <option value="">{t("media.noBrand", "No brand")}</option>
                  {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              )}
            </div>
          )} />
          {page < lastPage && (
            <div><Btn kind="ghost" onClick={loading ? undefined : () => setPage((p) => p + 1)}>{t("media.loadMore", "Load more")}</Btn></div>
          )}
        </>
      )}

      {deleting && (
        <Modal title={t("media.deleteTitle", "Delete this file?")} sub={t("media.deleteSub", "It's removed from storage. Posts already published keep their copy on each platform.")} onClose={() => setDeleting(null)} width={460}>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <Btn kind="ghost" onClick={() => setDeleting(null)}>{t("media.cancel", "Cancel")}</Btn>
            <Btn onClick={() => void confirmDelete()}>{t("media.deleteConfirm", "Delete")}</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}
