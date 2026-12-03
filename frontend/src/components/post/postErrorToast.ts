import { toast } from "sonner";
import type { TFunction } from "i18next";

export const BILLING_PATH = "/dashboard/billing";

/**
 * The composer's error toast for a failed save or upload. At the post limit
 * (backend code `post_limit`: the trial cap or a plan's posts per billing
 * period) it carries an Upgrade button to the Billing page.
 */
export function postErrorToast(
  res: { error?: string; code?: string },
  fallback: string,
  t: TFunction,
  navigate: (path: string) => void,
): void {
  const message = res.error || fallback;
  if (res.code === "post_limit") {
    toast.error(message, { action: { label: t("post.composer.upgrade", "Upgrade"), onClick: () => navigate(BILLING_PATH) } });
  } else {
    toast.error(message);
  }
}
