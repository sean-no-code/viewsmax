// A grid of media library items, shared by the Media page and the composer's
// "From library" picker. Thumbnails only; actions come from the caller.
import type { ReactNode } from "react";
import { resolveMediaUrl } from "@/lib/api-service";
import type { MediaAsset } from "@/lib/media-api";
import { Icon } from "@/components/analytics/primitives";

export function MediaThumb({ asset, size = 132 }: { asset: MediaAsset; size?: number }) {
  const src = resolveMediaUrl(asset.url);
  return (
    <div style={{ width: size, height: size, borderRadius: 12, overflow: "hidden", background: "var(--paper-2)", position: "relative", display: "grid", placeItems: "center" }}>
      {asset.type === "image"
        ? <img src={src} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        : <video src={src} muted preload="metadata" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
      {asset.type === "video" && (
        <span style={{ position: "absolute", left: 6, bottom: 6, background: "rgba(10,10,12,.7)", borderRadius: 999, padding: "2px 6px", display: "inline-flex" }}>
          <Icon name="film" size={12} stroke="#fff" />
        </span>
      )}
    </div>
  );
}

export function MediaGrid({ assets, size = 132, render }: { assets: MediaAsset[]; size?: number; render: (asset: MediaAsset) => ReactNode }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(${size}px, 1fr))`, gap: 14 }}>
      {assets.map((a) => <div key={a.id}>{render(a)}</div>)}
    </div>
  );
}
