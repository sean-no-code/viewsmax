import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import BrandSwitcher from "@/components/BrandSwitcher";
import { BrandScopeProvider } from "@/hooks/useBrandScope";
import { brandHeader, getBrandId, setBrandId } from "@/lib/brand-scope";

const authState = vi.hoisted(() => ({ user: null as unknown }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: authState.user, loading: false }) }));
vi.mock("@/components/post/useBrands", () => ({ refreshBrands: vi.fn() }));
vi.mock("@/components/post/useAccountDirectory", () => ({ refreshAccountDirectory: vi.fn() }));

const brands = [{ id: 1, name: "Acme" }, { id: 2, name: "Globex" }];
const agencyUser = (role: string, isOwner = false) => ({
  id: 7,
  agency: { role, owner_id: 1, owner_name: "Agency", is_owner: isOwner, brands },
});

const renderSwitcher = () => render(<BrandScopeProvider><BrandSwitcher /></BrandScopeProvider>);

describe("BrandSwitcher", () => {
  beforeEach(() => {
    vi.mocked(localStorage.getItem).mockReturnValue(null);
    setBrandId(null);
  });

  it("renders nothing outside an agency and sends no header", () => {
    authState.user = { id: 3, agency: null };
    const { container } = renderSwitcher();
    expect(container).toBeEmptyDOMElement();
    expect(brandHeader()).toEqual({});
  });

  it("starts on all brands for an admin", () => {
    authState.user = agencyUser("agency_admin", true);
    renderSwitcher();
    expect(screen.getByText("All brands")).toBeInTheDocument();
    expect(getBrandId()).toBeNull();
  });

  it("calls it all my brands for staff", () => {
    authState.user = agencyUser("agency_staff");
    renderSwitcher();
    expect(screen.getByText("All my brands")).toBeInTheDocument();
  });

  it("restores the remembered brand and sends it as X-Brand-Id", () => {
    vi.mocked(localStorage.getItem).mockImplementation((k: string) => (k === "vm_brand:7" ? "2" : null));
    authState.user = agencyUser("agency_admin", true);
    renderSwitcher();
    expect(getBrandId()).toBe(2);
    expect(brandHeader()).toEqual({ "X-Brand-Id": "2" });
  });

  it("ignores a remembered brand the user no longer has", () => {
    vi.mocked(localStorage.getItem).mockImplementation((k: string) => (k === "vm_brand:7" ? "99" : null));
    authState.user = agencyUser("client");
    renderSwitcher();
    expect(getBrandId()).toBeNull();
  });
});
