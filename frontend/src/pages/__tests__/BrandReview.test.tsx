import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import BrandReview from "@/pages/public/BrandReview";

const fetchMock = global.fetch as unknown as ReturnType<typeof vi.fn>;

const page = {
  agency: { name: "Northwind", logo_url: null, accent_color: "#1F6FEB" },
  brand: { name: "Acme" },
  posts: [{ id: 5, status: "review", caption: "Our new blend", media: [], scheduled_at: null, targets: [{ platform: "x", account: "Acme on X", caption: null }], comments: [] }],
};

const respond = (status: number, json: unknown) => Promise.resolve({ status, ok: status < 400, json: () => Promise.resolve(json) });

const renderPage = () => render(
  <MemoryRouter initialEntries={["/review/1-abc"]}>
    <Routes><Route path="/review/:token" element={<BrandReview />} /></Routes>
  </MemoryRouter>,
);

describe("BrandReview (no-login client review)", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.mocked(localStorage.getItem).mockReturnValue(null);
  });

  it("shows the brand's posts waiting for review", async () => {
    fetchMock.mockImplementation(() => respond(200, { data: page }));
    renderPage();
    expect(await screen.findByText("Our new blend")).toBeInTheDocument();
    expect(screen.getByText("Acme")).toBeInTheDocument();
    expect(screen.getByText("Waiting for review")).toBeInTheDocument();
  });

  it("asks for a name, then approves with it", async () => {
    fetchMock.mockImplementation((url: string, init?: { method?: string; body?: string }) =>
      init?.method === "POST"
        ? respond(200, { data: { ...page.posts[0], status: "approved" } })
        : respond(200, { data: page }));
    renderPage();
    await screen.findByText("Our new blend");

    fireEvent.click(screen.getByText("Approve"));
    expect(await screen.findByText("Add your name above first.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Cleo" } });
    fireEvent.click(screen.getByText("Approve"));

    await waitFor(() => expect(screen.getByText("Approved")).toBeInTheDocument());
    const [url, init] = fetchMock.mock.calls.find(([, i]) => i?.method === "POST")!;
    expect(url).toContain("/api/review/1-abc/posts/5/decision");
    expect(JSON.parse(init.body)).toEqual({ name: "Cleo", decision: "approved" });
  });

  it("asks for the password when the link has one", async () => {
    fetchMock.mockImplementation(() => respond(401, { code: "password_required", data: { agency: page.agency, brand: page.brand } }));
    renderPage();
    expect(await screen.findByText("Enter the password the agency gave you.")).toBeInTheDocument();
  });

  it("explains a link that was turned off", async () => {
    fetchMock.mockImplementation(() => respond(410, { code: "link_off" }));
    renderPage();
    expect(await screen.findByText("This review link has been turned off")).toBeInTheDocument();
  });
});
