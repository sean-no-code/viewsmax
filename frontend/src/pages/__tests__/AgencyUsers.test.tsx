import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AgencyUsers from "@/pages/agency/Users";

const authState = vi.hoisted(() => ({
  user: {
    id: 1,
    agency: { role: "agency_admin", owner_id: 1, owner_name: "Olive", is_owner: true, brands: [{ id: 5, name: "Client A" }] },
  },
}));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: authState.user, loading: false }) }));

const api = vi.hoisted(() => ({
  listMembers: vi.fn(),
  suggestMembers: vi.fn(),
  inviteMember: vi.fn(),
  updateMember: vi.fn(),
  removeMember: vi.fn(),
  resendInvite: vi.fn(),
}));
vi.mock("@/lib/agency-api", () => ({ agencyApi: api }));

const page = (rows: unknown[]) => ({
  success: true,
  data: { rows, meta: { total: rows.length, page: 1, per_page: 25, last_page: 1 }, owner: { id: 1, name: "Olive", email: "olive@example.com" } },
});

const renderPage = (url = "/dashboard/agency/users") =>
  render(<MemoryRouter initialEntries={[url]}><AgencyUsers /></MemoryRouter>);

describe("Agency users page", () => {
  beforeEach(() => {
    Object.values(api).forEach((f) => f.mockReset());
    api.suggestMembers.mockResolvedValue({ success: true, data: [] });
  });

  it("lists the owner and members with role, brands and invite status", async () => {
    api.listMembers.mockResolvedValue(page([
      { id: 10, user: { id: 2, name: "Sam", email: "sam@example.com" }, role: "agency_staff", status: "invited", brands: [{ id: 5, name: "Client A" }], invited_at: "2026-12-01T10:00:00Z", accepted_at: null },
    ]));

    renderPage();

    expect(await screen.findByText("Sam")).toBeInTheDocument();
    expect(screen.getByText("Olive")).toBeInTheDocument();
    expect(screen.getByText("Agency staff")).toBeInTheDocument();
    expect(screen.getByText("Invited", { selector: "button" })).toBeInTheDocument();
    expect(screen.getByText("Resend invite")).toBeInTheDocument();
  });

  it("sends filters and sort from the URL to the server", async () => {
    api.listMembers.mockResolvedValue(page([]));

    renderPage("/dashboard/agency/users?role=client,agency_staff&sort=email&dir=desc");

    await waitFor(() => expect(api.listMembers).toHaveBeenCalled());
    expect(api.listMembers).toHaveBeenLastCalledWith(expect.objectContaining({ role: ["client", "agency_staff"], sort: "email", dir: "desc", page: 1 }));
    expect(await screen.findByText("No users match these filters.")).toBeInTheDocument();
  });

  it("toggles the sort direction from a column header", async () => {
    api.listMembers.mockResolvedValue(page([]));
    renderPage();
    await waitFor(() => expect(api.listMembers).toHaveBeenCalled());

    fireEvent.click(screen.getByText(/^Name/, { selector: "th" }));

    await waitFor(() => expect(api.listMembers).toHaveBeenLastCalledWith(expect.objectContaining({ sort: "name", dir: "desc" })));
  });

  it("invites a user with a role and brands", async () => {
    api.listMembers.mockResolvedValue(page([]));
    api.inviteMember.mockResolvedValue({ success: true, data: {} });
    renderPage();
    await screen.findByText(/No one else is in your agency yet/);

    fireEvent.click(screen.getByText("Invite user"));
    const [name, email] = screen.getAllByRole("textbox");
    fireEvent.change(name, { target: { value: "Cleo" } });
    fireEvent.change(email, { target: { value: "cleo@example.com" } });
    fireEvent.click(screen.getByLabelText(/^Client/));
    fireEvent.click(screen.getByText("Client A"));
    fireEvent.click(screen.getByText("Send invite"));

    await waitFor(() => expect(api.inviteMember).toHaveBeenCalledWith({ name: "Cleo", email: "cleo@example.com", role: "client", brand_ids: [5] }));
  });
});
