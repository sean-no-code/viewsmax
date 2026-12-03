// Logo tiles for the comparison pages: the ViewsMax mark, and each
// competitor's site icon (compare-pages.ts logoUrl) on a white tile. If an
// icon fails to load the tile falls back to the product's initial, so a page
// never shows a broken image.
import { useState } from "react";
import vmIcon from "@/assets/icon.svg";
import { logoUrl, type ProductProfile } from "@/lib/compare-pages";

const tile = "grid shrink-0 place-items-center overflow-hidden rounded-xl border border-line-1 bg-white";

export function ViewsMaxLogo({ size = 40 }: { size?: number }) {
  return <img src={vmIcon} alt="" aria-hidden width={size} height={size} className="shrink-0 rounded-xl" style={{ width: size, height: size }} />;
}

export function CompetitorLogo({ p, size = 40 }: { p: ProductProfile; size?: number }) {
  const [failed, setFailed] = useState(false);
  const src = logoUrl(p);
  return (
    <span className={tile} style={{ width: size, height: size }} aria-hidden>
      {src && !failed ? (
        <img
          src={src}
          alt=""
          width={Math.round(size * 0.68)}
          height={Math.round(size * 0.68)}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          style={{ width: Math.round(size * 0.68), height: Math.round(size * 0.68), objectFit: "contain" }}
        />
      ) : (
        <span className="font-display font-extrabold text-ink-on-paper-2" style={{ fontSize: Math.round(size * 0.42) }}>
          {p.name.charAt(0).toUpperCase()}
        </span>
      )}
    </span>
  );
}

/** Either product's tile: the ViewsMax mark for ViewsMax, the site icon for anyone else. */
export function ProductLogo({ p, size = 40 }: { p: ProductProfile; size?: number }) {
  return p.key === "viewsmax" ? <ViewsMaxLogo size={size} /> : <CompetitorLogo p={p} size={size} />;
}
