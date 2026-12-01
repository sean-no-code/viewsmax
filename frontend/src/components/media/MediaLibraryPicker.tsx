// Composer → "From library": pick images (and at most one video) already in
// the media library for the brand being worked in. Nothing is uploaded again.
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Modal } from "@/components/analytics/Modal";
import { Btn, Icon } from "@/components/analytics/primitives";
import { mediaApi, type MediaAsset } from "@/lib/media-api";
import { MediaGrid, MediaThumb } from "@/components/media/MediaGrid";

export default function MediaLibraryPicker({ onPick, onClose }: { onPick: (assets: MediaAsset[]) => void; onClose: () => void }) {
  const { t } = useTranslation();
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [picked, setPicked] = useState<MediaAsset[]>([]);

  useEffect(() => {
    let live = true;
    setLoading(true);
    void mediaApi.list({ page }).then((r) => {
      if (!live) return;
      setLoading(false);
      if (!r.success || !r.data) { toast.error(r.error); return; }
      setAssets((prev) => (page === 1 ? r.data!.assets : [...prev, ...r.data!.assets]));
      setLastPage(r.data.meta.last_page);
    });
    return () => { live = false; };
  }, [page]);

  // One video per post: picking a video replaces a video already picked.
  const toggle = (a: MediaAsset) =>
    setPicked((p) => p.some((x) => x.id === a.id)
      ? p.filter((x) => x.id !== a.id)
      : a.type === "video" ? [...p.filter((x) => x.type !== "video"), a] : [...p, a]);

  return (
    <Modal title={t("media.picker.title", "Media library")} sub={t("media.picker.sub", "Pick images, or one video, to add to the post.")} onClose={onClose} width={760}>
      {!loading && assets.length === 0 ? (
        <div style={{ padding: 30, textAlign: "center", color: "var(--ink-on-paper-3)", fontSize: 14 }}>
          {t("media.picker.empty", "Nothing here yet. Files you upload are kept in the library.")}
        </div>
      ) : (
        <MediaGrid assets={assets} size={120} render={(a) => {
          const on = picked.some((x) => x.id === a.id);
          return (
            <button onClick={() => toggle(a)} aria-pressed={on} style={{ position: "relative", padding: 0, border: on ? "3px solid var(--vm-red)" : "3px solid transparent", borderRadius: 15, background: "none", cursor: "pointer" }}>
              <MediaThumb asset={a} size={114} />
              {on && (
                <span style={{ position: "absolute", top: 6, right: 6, background: "var(--vm-red)", borderRadius: 999, width: 22, height: 22, display: "grid", placeItems: "center" }}>
                  <Icon name="check" size={13} stroke="#fff" />
                </span>
              )}
            </button>
          );
        }} />
      )}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 18, gap: 10 }}>
        {page < lastPage ? <Btn kind="ghost" size="sm" onClick={loading ? undefined : () => setPage((p) => p + 1)}>{t("media.loadMore", "Load more")}</Btn> : <span />}
        <div style={{ display: "flex", gap: 10 }}>
          <Btn kind="ghost" onClick={onClose}>{t("media.picker.cancel", "Cancel")}</Btn>
          <Btn onClick={picked.length ? () => { onPick(picked); onClose(); } : undefined}>
            {t("media.picker.add", { count: picked.length, defaultValue_one: "Add {{count}} item", defaultValue_other: "Add {{count}} items" })}
          </Btn>
        </div>
      </div>
    </Modal>
  );
}
