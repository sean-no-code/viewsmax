import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import AgencyReportSettings from "@/components/agency/AgencyReportSettings";

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: { id: 1, agency: { role: "agency_admin", owner_id: 1, owner_name: "Northwind", is_owner: true, brands: [{ id: 4, name: "Acme" }] } },
    refreshUser: vi.fn(),
  }),
}));

const api = vi.hoisted(() => ({
  branding: vi.fn(),
  saveBranding: vi.fn(),
  deleteLogo: vi.fn(),
  reportSchedules: vi.fn(),
  saveReportSchedule: vi.fn(),
  deleteReportSchedule: vi.fn(),
  sendReportNow: vi.fn(),
  previewReport: vi.fn(),
}));
vi.mock("@/lib/agency-api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/agency-api")>("@/lib/agency-api");
  return { ...actual, agencyApi: api };
});

describe("AgencyReportSettings", () => {
  beforeEach(() => {
    Object.values(api).forEach((f) => f.mockReset());
    api.branding.mockResolvedValue({ success: true, data: { agency_name: "Northwind", accent_color: "#1F6FEB", logo_url: null } });
    api.reportSchedules.mockResolvedValue({ success: true, data: [] });
  });

  it("loads and saves branding", async () => {
    api.saveBranding.mockResolvedValue({ success: true, data: { agency_name: "Northwind Social", accent_color: "#1F6FEB", logo_url: null } });
    render(<AgencyReportSettings />);

    const name = await screen.findByDisplayValue("Northwind");
    fireEvent.change(name, { target: { value: "Northwind Social" } });
    fireEvent.click(screen.getByText("Save branding"));

    await waitFor(() => expect(api.saveBranding).toHaveBeenCalledWith({ agency_name: "Northwind Social", accent_color: "#1F6FEB", logo: undefined }));
  });

  it("creates a weekly all-brands schedule from the dialog", async () => {
    api.saveReportSchedule.mockResolvedValue({ success: true, data: {} });
    render(<AgencyReportSettings />);
    await screen.findByText("No scheduled reports yet.");

    fireEvent.click(screen.getByText("New schedule"));
    fireEvent.change(screen.getByLabelText("Recipients"), { target: { value: "a@example.com, b@example.com" } });
    fireEvent.click(screen.getByText("Save"));

    await waitFor(() => expect(api.saveReportSchedule).toHaveBeenCalledWith(null, {
      brand_id: null,
      frequency: "weekly",
      recipients: ["a@example.com", "b@example.com"],
      reports: ["profile", "posts"],
    }));
  });
});
