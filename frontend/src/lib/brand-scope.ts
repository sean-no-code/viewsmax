// The brand an agency user is working in. Every API call sends it as the
// X-Brand-Id header (src/lib/api-service.ts), and the backend narrows posts,
// accounts, analytics, offers and media to it (App\Support\BrandScope).
// null = no header: every brand for an agency admin, every assigned brand for
// staff and clients. Remembered per user in localStorage, so a reload stays in
// the same brand. State lives in useBrandScope (src/hooks/useBrandScope.tsx).

export const BRAND_HEADER = "X-Brand-Id";

let current: number | null = null;

const storageKey = (userId: string | number) => `vm_brand:${userId}`;

export function getBrandId(): number | null {
  return current;
}

export function setBrandId(id: number | null, userId?: string | number): void {
  current = id;
  if (userId !== undefined) {
    try {
      if (id === null) localStorage.removeItem(storageKey(userId));
      else localStorage.setItem(storageKey(userId), String(id));
    } catch {
      // Private mode / blocked storage: the choice lasts until reload.
    }
  }
}

export function storedBrandId(userId: string | number): number | null {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    const id = raw ? Number(raw) : NaN;
    return Number.isFinite(id) ? id : null;
  } catch {
    return null;
  }
}

/** Spread into a request's headers. */
export function brandHeader(): Record<string, string> {
  return current === null ? {} : { [BRAND_HEADER]: String(current) };
}
