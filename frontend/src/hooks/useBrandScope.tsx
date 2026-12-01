import { createContext, useContext, useState, type ReactNode } from "react";
import { useAuth } from "@/hooks/useAuth";
import { getBrandId, setBrandId, storedBrandId } from "@/lib/brand-scope";
import { isAgencyAdmin, type AgencyBrand } from "@/lib/access";
import { refreshBrands } from "@/components/post/useBrands";
import { refreshAccountDirectory } from "@/components/post/useAccountDirectory";

/**
 * The agency brand switcher's state. Agency users (owner, admins, staff,
 * clients) pick one brand or all of theirs; everyone else has no brand and no
 * header is sent. The chosen brand is applied to the API client during render,
 * so a page's first fetch already carries it, and DashboardLayout keys its
 * Outlet on it so every page reloads its data on a switch.
 */
interface BrandScopeValue {
  /** Brands this user may switch between (all of the agency's for an admin). */
  brands: AgencyBrand[];
  /** The brand being worked in; null = all brands (all of theirs for staff/clients). */
  currentBrandId: number | null;
  currentBrand: AgencyBrand | null;
  /** Shown at all: the user is in an agency. */
  enabled: boolean;
  /** "All brands" for admins, "All my brands" for staff and clients. */
  allLabelIsMine: boolean;
  selectBrand: (id: number | null) => void;
}

const BrandScopeContext = createContext<BrandScopeValue>({
  brands: [],
  currentBrandId: null,
  currentBrand: null,
  enabled: false,
  allLabelIsMine: false,
  selectBrand: () => {},
});

export function BrandScopeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const brands = user?.agency?.brands ?? [];
  const userId = user?.id;
  const [chosen, setChosen] = useState<{ userId: string | number; id: number | null } | null>(null);

  let currentBrandId: number | null = null;
  if (user?.agency && userId !== undefined) {
    const pick = chosen && chosen.userId === userId ? chosen.id : storedBrandId(userId);
    currentBrandId = pick !== null && brands.some((b) => b.id === pick) ? pick : null;
  }

  // Idempotent: keeps the API client's header in step before children fetch.
  if (getBrandId() !== currentBrandId) setBrandId(currentBrandId);

  const selectBrand = (id: number | null) => {
    if (userId === undefined) return;
    setBrandId(id, userId);
    setChosen({ userId, id });
    // Module caches hold the previous brand's lists.
    refreshBrands();
    refreshAccountDirectory();
  };

  return (
    <BrandScopeContext.Provider
      value={{
        brands,
        currentBrandId,
        currentBrand: brands.find((b) => b.id === currentBrandId) ?? null,
        enabled: !!user?.agency,
        allLabelIsMine: !!user?.agency && !isAgencyAdmin(user),
        selectBrand,
      }}
    >
      {children}
    </BrandScopeContext.Provider>
  );
}

export function useBrandScope(): BrandScopeValue {
  return useContext(BrandScopeContext);
}
