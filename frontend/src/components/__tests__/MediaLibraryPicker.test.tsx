import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import MediaLibraryPicker from "@/components/media/MediaLibraryPicker";

const list = vi.hoisted(() => vi.fn());
vi.mock("@/lib/media-api", () => ({ mediaApi: { list } }));

const asset = (id: number, type: "image" | "video") => ({ id, type, url: `https://cdn.example/${id}`, path: `posts/1/${id}`, bytes: 10, brand_id: null, created_at: "2026-12-01T10:00:00Z" });

describe("MediaLibraryPicker", () => {
  it("adds the picked items, keeping a single video", async () => {
    list.mockResolvedValue({ success: true, data: { assets: [asset(1, "image"), asset(2, "video"), asset(3, "video")], meta: { total: 3, page: 1, last_page: 1 } } });
    const onPick = vi.fn();
    render(<MediaLibraryPicker onPick={onPick} onClose={() => {}} />);

    await waitFor(() => expect(screen.getAllByRole("button", { pressed: false }).length).toBe(3));
    const tiles = screen.getAllByRole("button", { pressed: false });
    fireEvent.click(tiles[0]);
    fireEvent.click(tiles[1]);
    fireEvent.click(tiles[2]); // a second video replaces the first
    fireEvent.click(screen.getByText("Add 2 items"));

    expect(onPick).toHaveBeenCalledWith([asset(1, "image"), asset(3, "video")]);
  });

  it("says when the library is empty", async () => {
    list.mockResolvedValue({ success: true, data: { assets: [], meta: { total: 0, page: 1, last_page: 1 } } });
    render(<MediaLibraryPicker onPick={() => {}} onClose={() => {}} />);
    expect(await screen.findByText(/Nothing here yet/)).toBeInTheDocument();
  });
});
