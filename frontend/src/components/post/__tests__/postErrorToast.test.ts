import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TFunction } from "i18next";

const toastError = vi.hoisted(() => vi.fn());
vi.mock("sonner", () => ({ toast: { error: toastError } }));

import { postErrorToast, BILLING_PATH } from "@/components/post/postErrorToast";
import { viewsMaxApi } from "@/lib/api-service";

const t = ((_key: string, fallback: string) => fallback) as unknown as TFunction;

describe("composer error toast", () => {
  beforeEach(() => vi.clearAllMocks());

  it("offers Upgrade to Billing at the post limit", () => {
    const navigate = vi.fn();
    postErrorToast({ error: "You've used all 400 posts included in Starter this billing period.", code: "post_limit" }, "Couldn't save the post.", t, navigate);

    expect(toastError).toHaveBeenCalledTimes(1);
    const [message, options] = toastError.mock.calls[0];
    expect(message).toMatch(/all 400 posts/);
    expect(options.action.label).toBe("Upgrade");
    options.action.onClick();
    expect(navigate).toHaveBeenCalledWith(BILLING_PATH);
  });

  it("shows any other error plainly, falling back when there is no message", () => {
    postErrorToast({ error: "Caption too long for X." }, "Couldn't save the post.", t, vi.fn());
    postErrorToast({}, "Couldn't save the post.", t, vi.fn());

    expect(toastError.mock.calls).toEqual([["Caption too long for X."], ["Couldn't save the post."]]);
  });
});

describe("post save errors carry the backend code", () => {
  it("returns post_limit from a refused create and update", async () => {
    const body = { code: "post_limit", message: "You've used all 400 posts included in Starter this billing period.", used: 400, cap: 400 };
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 422, json: () => Promise.resolve(body) });
    vi.stubGlobal("fetch", fetchMock);

    const created = await viewsMaxApi.createPost({ caption: "hi", platforms: ["x"], status: "scheduled" } as never);
    const updated = await viewsMaxApi.updatePost(1, { status: "scheduled" } as never);

    for (const result of [created, updated]) {
      expect(result.success).toBe(false);
      expect(result.code).toBe("post_limit");
      expect(result.error).toMatch(/all 400 posts/);
    }
    vi.unstubAllGlobals();
  });
});
