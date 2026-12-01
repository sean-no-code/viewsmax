import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ReviewPanel from "@/components/post/ReviewPanel";
import type { Post } from "@/lib/api-service";

const authState = vi.hoisted(() => ({ user: null as unknown }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: authState.user, loading: false }) }));

const api = vi.hoisted(() => ({
  assignees: vi.fn(),
  reviewComments: vi.fn(),
  addReviewComment: vi.fn(),
  deleteReviewComment: vi.fn(),
  reviewPost: vi.fn(),
}));
vi.mock("@/lib/agency-api", () => ({ agencyApi: api }));

const post = { id: 9, status: "review", caption: "Hi", media: [], scheduled_at: null, user_id: 1, created_at: "", updated_at: "", assigned_to_user_id: null, assignee: null } as unknown as Post;
const agency = (role: string) => ({ id: 5, agency: { role, owner_id: 1, owner_name: "A", is_owner: false, brands: [] } });

describe("ReviewPanel", () => {
  beforeEach(() => {
    Object.values(api).forEach((f) => f.mockReset());
    api.assignees.mockResolvedValue({ success: true, data: [{ id: 1, name: "Owner", role: "agency_admin" }] });
    api.reviewComments.mockResolvedValue({
      success: true,
      data: [{ id: 3, kind: "comment", body: "Swap the image", author: { id: 7, name: "Cleo", external: true }, created_at: "2026-12-01T10:00:00Z" }],
    });
  });

  it("shows the thread, marking a client's review-link comment", async () => {
    authState.user = agency("agency_staff");
    render(<ReviewPanel post={post} onChange={() => {}} />);
    expect(await screen.findByText("Swap the image")).toBeInTheDocument();
    expect(screen.getByText(/client/)).toBeInTheDocument();
  });

  it("lets staff comment but not approve", async () => {
    authState.user = agency("agency_staff");
    render(<ReviewPanel post={post} onChange={() => {}} />);
    await screen.findByText("Swap the image");
    expect(screen.queryByText("Approve")).toBeNull();
    expect(screen.getByText("Comment")).toBeInTheDocument();
  });

  it("lets an admin approve with a note", async () => {
    authState.user = agency("agency_admin");
    const approved = { ...post, status: "approved" };
    api.reviewPost.mockResolvedValue({ success: true, data: approved });
    const onChange = vi.fn();
    render(<ReviewPanel post={post} onChange={onChange} />);
    await screen.findByText("Swap the image");

    fireEvent.change(screen.getByPlaceholderText("Add a comment…"), { target: { value: "Ship it" } });
    fireEvent.click(screen.getByText("Approve"));

    await waitFor(() => expect(api.reviewPost).toHaveBeenCalledWith(9, "approved", "Ship it"));
    expect(onChange).toHaveBeenCalledWith(approved);
  });
});
