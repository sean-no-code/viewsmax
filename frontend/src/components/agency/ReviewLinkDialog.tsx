// A brand's no-login client review link: create it (optionally with a
// password), copy it, make a new one or turn it off. Clients approve or ask
// for changes there; the agency still schedules approved posts.
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { agencyApi, type ReviewLink } from "@/lib/agency-api";

export default function ReviewLinkDialog({ brand, onClose }: { brand: { id: number; name: string }; onClose: () => void }) {
  const { t } = useTranslation();
  const [link, setLink] = useState<ReviewLink | null>(null);
  const [loading, setLoading] = useState(true);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void agencyApi.reviewLink(brand.id).then((r) => { setLink(r.data ?? null); setLoading(false); });
  }, [brand.id]);

  const create = async () => {
    setBusy(true);
    const r = await agencyApi.createReviewLink(brand.id, password.trim() || undefined);
    setBusy(false);
    if (r.success && r.data) { setLink(r.data); setPassword(""); toast.success(t("agency.reviewLink.created", "Review link ready.")); }
    else toast.error(r.error);
  };

  const revoke = async () => {
    const r = await agencyApi.revokeReviewLink(brand.id);
    if (r.success) { setLink(null); toast.success(t("agency.reviewLink.revoked", "Link turned off.")); }
    else toast.error(r.error);
  };

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link.url);
      toast.success(t("agency.reviewLink.copied", "Link copied."));
    } catch {
      toast.error(t("agency.reviewLink.copyFailed", "Couldn't copy. Select the link and copy it."));
    }
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("agency.reviewLink.title", "Client review link · {{brand}}", { brand: brand.name })}</DialogTitle>
          <DialogDescription>
            {t("agency.reviewLink.description", "Your client opens this link without an account to comment on, approve or ask for changes to {{brand}}'s posts waiting for approval. Approved posts still need scheduling here.", { brand: brand.name })}
          </DialogDescription>
        </DialogHeader>
        {loading ? null : link ? (
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input readOnly value={link.url} onFocus={(e) => e.currentTarget.select()} aria-label={t("agency.reviewLink.url", "Review link")} />
              <Button onClick={() => void copy()}>{t("agency.reviewLink.copy", "Copy")}</Button>
            </div>
            <p className="text-sm text-muted-foreground">
              {link.has_password ? t("agency.reviewLink.withPassword", "Protected with a password.") : t("agency.reviewLink.noPassword", "Anyone with the link can open it.")}{" "}
              {link.last_viewed_at
                ? t("agency.reviewLink.lastOpened", "Last opened {{date}}.", { date: new Date(link.last_viewed_at).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) })
                : t("agency.reviewLink.neverOpened", "Not opened yet.")}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => void revoke()}>{t("agency.reviewLink.turnOff", "Turn off")}</Button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{t("agency.reviewLink.none", "No link yet.")}</p>
        )}
        {!loading && (
          <div className="space-y-2 border-t border-border pt-4">
            <Label htmlFor="review-password">{t("agency.reviewLink.password", "Password (optional)")}</Label>
            <div className="flex gap-2">
              <Input id="review-password" type="text" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t("agency.reviewLink.passwordPlaceholder", "Leave empty for no password")} />
              <Button onClick={() => void create()} disabled={busy}>
                {link ? t("agency.reviewLink.newLink", "New link") : t("agency.reviewLink.create", "Create link")}
              </Button>
            </div>
            {link && <p className="text-xs text-muted-foreground">{t("agency.reviewLink.newLinkHint", "A new link stops the current one working.")}</p>}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
