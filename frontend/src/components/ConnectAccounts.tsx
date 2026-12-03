import { useEffect, useState } from "react";
import { Loader2, Check, X as XIcon, AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  viewsMaxApi,
  accountNeedsReconnect,
  type Connection,
  type OAuthProvider,
  type PlanBilling,
  type SocialAccount,
  type SocialPlatformInfo,
} from "@/lib/api-service";
import { intervalSuffix, money } from "@/lib/pricing-tiers";
import { BrandIcon } from "@/components/post/brand-icons";
import { PMAP, PAvatar } from "@/components/post/composer";
import { refreshAccountDirectory } from "@/components/post/useAccountDirectory";
import { BeehiivIntegration } from "@/components/BeehiivIntegration";
import { TelegramConnectDialog } from "@/components/TelegramConnectDialog";
import {
  connectProvider,
  connectSocialPlatform,
  isProviderConfigured,
  PROVIDER_CONFIG,
} from "@/lib/oauth-connect";
import { isMockApi } from "@/lib/mock-api";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

interface ConnectAccountsProps {
  mode: "onboarding" | "settings";
  onAnyConnected?: () => void;
}

// Each platform lists/renders through one of two backend systems:
//  - "legacy": the Connection store (`/api/connections`).
//  - "social": the SocialAccount store (`/api/social/*`) — multi-account.
// `connectVia` overrides the CONNECT method independently of listing: YouTube
// lists as multi-account (social) but still connects through the legacy
// YouTube-OAuth flow, which also populates the channels/analytics data the
// legacy `social` provider path wouldn't.
type ConnectSystem = "legacy" | "social";

interface ProviderEntry {
  key: string;
  system: ConnectSystem;
  connectVia?: ConnectSystem;
}

const PROVIDERS: ProviderEntry[] = [
  { key: "tiktok", system: "social" },
  { key: "instagram", system: "social" },
  { key: "x", system: "social" },
  { key: "linkedin", system: "social" },
  { key: "threads", system: "social" },
  { key: "facebook", system: "social" },
  { key: "bluesky", system: "social" },
  { key: "pinterest", system: "social" },
  { key: "telegram", system: "social" },
  { key: "youtube", system: "social", connectVia: "legacy" },
];

const labelFor = (key: string): string =>
  (PROVIDER_CONFIG as Record<string, { label: string }>)[key]?.label || PMAP[key]?.name || key;

const ConnectAccounts = ({ mode, onAnyConnected }: ConnectAccountsProps) => {
  const { t } = useTranslation();
  const [connections, setConnections] = useState<Connection[]>([]);
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [platforms, setPlatforms] = useState<SocialPlatformInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [blueskyOpen, setBlueskyOpen] = useState(false);
  const [blueskyId, setBlueskyId] = useState("");
  const [blueskyPassword, setBlueskyPassword] = useState("");
  const [telegramOpen, setTelegramOpen] = useState(false);
  // "Follow us" is ticked by default; this holds the platforms the user unticked.
  const [noFollow, setNoFollow] = useState<Record<string, boolean>>({});
  // What the live subscription bills (per-channel pricing): null = no live
  // subscription yet, undefined = not known (the lookup failed), so a connect
  // can say what it adds to the bill before it happens.
  const [billing, setBilling] = useState<PlanBilling | null | undefined>(undefined);

  // The current plan's billing, never throwing: the Connections page works without it.
  const loadBilling = async (): Promise<PlanBilling | null | undefined> => {
    try {
      const res = await viewsMaxApi.getCurrentPlan();
      if (!res.success) return null; // "No active plan found"
      return res.data?.billing ?? null;
    } catch {
      return undefined;
    }
  };

  const loadAll = async () => {
    const [legacy, social, catalog, bill] = await Promise.all([
      viewsMaxApi.getConnections(),
      viewsMaxApi.getSocialAccounts(),
      viewsMaxApi.getSocialPlatforms(),
      loadBilling(),
    ]);
    if (legacy.success && legacy.data) setConnections(legacy.data);
    if (social.success && social.data) setAccounts(social.data);
    if (catalog.success && catalog.data) setPlatforms(catalog.data);
    setBilling(bill);
    setLoading(false);
  };

  // The price notice next to a Connect button. A per-channel subscriber sees
  // what one more channel adds (prorated by the backend once it is connected);
  // someone not subscribed yet is told the channel counts once billing starts;
  // a grandfathered flat price says nothing, since a channel costs it nothing.
  const connectNote = (): string | null => {
    if (billing === null) return t("connections.billing.countsWhenBillingStarts", "Counts toward your plan when billing starts");
    if (billing?.per_channel && billing.next_channel_delta_cents > 0) {
      return t("connections.billing.addsToPlan", "Adds {{amount}} to your plan", {
        amount: `${money(billing.next_channel_delta_cents / 100, billing.currency || "USD")}${intervalSuffix(billing.interval ?? "month")}`,
      });
    }
    // Every plan bills at least one channel: with none in use, the first connect fills it.
    if (billing?.per_channel && billing.next_channel_delta_cents === 0) {
      return t("connections.billing.includedInPlan", "Included in your plan");
    }
    return null;
  };
  const ConnectNote = () => {
    const note = connectNote();
    return note ? <span className="text-xs text-muted-foreground text-right">{note}</span> : null;
  };

  useEffect(() => {
    loadAll();
  }, []);

  const legacyConn = (key: string) => connections.find((c) => c.provider === key);
  const socialAcct = (key: string) => accounts.find((a) => a.platform === key);

  const isConnected = (e: ProviderEntry) =>
    e.system === "legacy" ? !!legacyConn(e.key) : !!socialAcct(e.key);

  // A social account with an expired/revoked token exists but can't publish —
  // it must show as "needs reconnecting", never as a green "Connected".
  const needsReconnect = (e: ProviderEntry): boolean => {
    if (e.system !== "social") return false; // legacy store has no token status yet
    const a = socialAcct(e.key);
    return !!a && accountNeedsReconnect(a);
  };

  const accountName = (e: ProviderEntry): string => {
    if (e.system === "legacy") return legacyConn(e.key)?.account_name ?? "";
    const a = socialAcct(e.key);
    return a?.name || (a?.username ? `@${a.username}` : "");
  };

  const accountAvatar = (e: ProviderEntry): string | null => {
    if (e.system === "legacy") return legacyConn(e.key)?.avatar_url || null;
    return socialAcct(e.key)?.avatar_url || null;
  };

  // Connectable: the backend's `available` says whether the platform has
  // its credentials. Falls back to `configured` so a frontend
  // deployed ahead of the backend keeps working.
  const isConfigured = (e: ProviderEntry): boolean => {
    if (e.system === "legacy") return isProviderConfigured(e.key as OAuthProvider) || isMockApi();
    const p = platforms.find((p) => p.platform === e.key);
    return p?.available ?? p?.configured ?? true;
  };

  // Our handle on a platform that offers "Follow us" (X, Bluesky), else null.
  const followHandle = (key: string): string | null =>
    platforms.find((p) => p.platform === key)?.follow_us ?? null;
  const wantsFollow = (key: string): boolean => !!followHandle(key) && !noFollow[key];

  const handleConnect = async (e: ProviderEntry) => {
    // Bluesky has no OAuth — it connects with a handle + app password.
    if (e.key === "bluesky") {
      setBlueskyOpen(true);
      return;
    }
    // Telegram has no OAuth either — the user posts a one-time code in the chat.
    if (e.key === "telegram") {
      setTelegramOpen(true);
      return;
    }
    setBusyKey(e.key);
    try {
      // Connect method can differ from the listing system (see ProviderEntry).
      if ((e.connectVia ?? e.system) === "legacy") await connectProvider(e.key as OAuthProvider);
      else await connectSocialPlatform(e.key, wantsFollow(e.key));
      await loadAll();
      refreshAccountDirectory();
      toast.success(t("connections.accounts.connectedToast", "{{platform}} connected!", { platform: labelFor(e.key) }));
      onAnyConnected?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("connections.accounts.connectFailed", "Failed to connect account."));
    } finally {
      setBusyKey(null);
    }
  };

  const handleBlueskyConnect = async () => {
    if (!blueskyId.trim() || !blueskyPassword.trim()) {
      toast.error(t("connections.bluesky.missingFields", "Enter your Bluesky handle and an app password."));
      return;
    }
    setBusyKey("bluesky");
    const res = await viewsMaxApi.connectBlueskyAccount(blueskyId.trim(), blueskyPassword.trim(), wantsFollow("bluesky"));
    setBusyKey(null);
    if (!res.success) {
      toast.error(res.error || t("connections.bluesky.connectFailed", "Failed to connect Bluesky."));
      return;
    }
    setBlueskyOpen(false);
    setBlueskyId("");
    setBlueskyPassword("");
    await loadAll();
    refreshAccountDirectory();
    toast.success(t("connections.bluesky.connected", "Bluesky connected!"));
    onAnyConnected?.();
  };

  const handleTelegramConnected = async () => {
    setTelegramOpen(false);
    await loadAll();
    refreshAccountDirectory();
    toast.success(t("connections.telegram.connected", "Telegram connected!"));
    onAnyConnected?.();
  };

  const disconnectSocialAccountRow = async (e: ProviderEntry, accountId: number) => {
    setBusyKey(`${e.key}:${accountId}`);
    const result = await viewsMaxApi.disconnectSocialAccount(accountId);
    if (result.success) {
      await loadAll();
      refreshAccountDirectory();
      toast.success(t("connections.accounts.accountDisconnectedToast", "{{platform}} account disconnected.", { platform: labelFor(e.key) }));
    } else {
      toast.error(result.error || t("connections.accounts.disconnectFailed", "Failed to disconnect."));
    }
    setBusyKey(null);
  };

  const handleDisconnect = async (e: ProviderEntry) => {
    setBusyKey(e.key);
    const result =
      e.system === "legacy"
        ? await viewsMaxApi.disconnectConnection(legacyConn(e.key)!.id)
        : await viewsMaxApi.disconnectSocialAccount(socialAcct(e.key)!.id);
    if (result.success) {
      await loadAll();
      refreshAccountDirectory();
      toast.success(t("connections.accounts.disconnectedToast", "{{platform}} disconnected.", { platform: labelFor(e.key) }));
    } else {
      toast.error(result.error || t("connections.accounts.disconnectFailed", "Failed to disconnect."));
    }
    setBusyKey(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-6">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    // Two-column grid in BOTH modes so all providers stay above the fold —
    // the settings page grew too tall as providers/accounts were added.
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {PROVIDERS.map((entry) => {
        // Social-store platforms can hold several accounts — render one card
        // per provider with a sub-row per connected account + "Add account".
        if (entry.system === "social") {
          const accts = accounts.filter((a) => a.platform === entry.key);
          const configured = isConfigured(entry);
          const isBusy = busyKey === entry.key;
          const accent = PMAP[entry.key]?.accent ?? "#0A0A0C";
          const follow = configured ? followHandle(entry.key) : null;

          return (
            <div key={entry.key} className="rounded-lg border p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full" style={{ background: accent }}>
                    <BrandIcon platform={entry.key} size={18} color="#fff" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{labelFor(entry.key)}</p>
                    {accts.length === 0 && (
                      <p className="truncate text-sm text-muted-foreground">
                        {configured ? t("connections.accounts.notConnected", "Not connected") : t("connections.accounts.comingSoon", "Coming soon")}
                      </p>
                    )}
                  </div>
                </div>
                {/* Nothing to click on a platform the user can't connect yet:
                    "Coming soon" says it, a greyed-out Connect only invites a
                    click that does nothing. */}
                {configured && (
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Button size="sm" className="shrink-0" disabled={isBusy} onClick={() => handleConnect(entry)}>
                      {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : accts.length ? t("connections.accounts.addAccount", "Add account") : t("connections.accounts.connect", "Connect")}
                    </Button>
                    <ConnectNote />
                  </div>
                )}
              </div>
              {follow && (
                <label className="mt-2 flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
                  <Checkbox
                    checked={!noFollow[entry.key]}
                    onCheckedChange={(checked) => setNoFollow((prev) => ({ ...prev, [entry.key]: checked !== true }))}
                  />
                  {t("connections.accounts.followUs", "Follow us (@{{handle}}) when you connect", { handle: follow })}
                </label>
              )}
              {accts.length > 0 && (
                <div className="mt-3 space-y-2">
                  {accts.map((a) => {
                    const stale = accountNeedsReconnect(a);
                    const rowBusy = busyKey === `${entry.key}:${a.id}`;
                    return (
                      <div key={a.id} className="flex items-center justify-between rounded-md bg-muted/40 px-3 py-1.5">
                        <div className="flex min-w-0 items-center gap-2">
                          <PAvatar id={entry.key} size={28} avatarUrl={a.avatar_url} />
                          <span className="truncate text-sm">{a.name || (a.username ? `@${a.username}` : t("connections.accounts.accountFallback", "Account {{id}}", { id: a.id }))}</span>
                          {stale ? (
                            <span className="flex items-center gap-1 text-xs text-amber-600">
                              <AlertTriangle className="h-3 w-3" /> {t("connections.accounts.expired", "expired")}
                            </span>
                          ) : (
                            <Check className="h-3.5 w-3.5 text-green-600" />
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {stale && (
                            <Button size="sm" disabled={rowBusy || isBusy} onClick={() => handleConnect(entry)}>
                              <RefreshCw className="h-4 w-4" />
                              <span className="ml-1">{t("connections.accounts.reconnect", "Reconnect")}</span>
                            </Button>
                          )}
                          {mode === "settings" && (
                            <Button variant="outline" size="sm" disabled={rowBusy} onClick={() => disconnectSocialAccountRow(entry, a.id)}>
                              {rowBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <XIcon className="h-4 w-4" />}
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

            </div>
          );
        }

        const connected = isConnected(entry);
        const broken = needsReconnect(entry);
        const configured = isConfigured(entry);
        const isBusy = busyKey === entry.key;
        const accent = PMAP[entry.key]?.accent ?? "#0A0A0C";

        return (
          <div
            key={entry.key}
            className="flex items-center justify-between gap-3 rounded-lg border p-3"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              {connected && accountAvatar(entry) ? (
                <PAvatar id={entry.key} size={36} avatarUrl={accountAvatar(entry)} />
              ) : (
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full"
                  style={{ background: accent }}
                >
                  <BrandIcon platform={entry.key} size={18} color="#fff" />
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate font-medium">{labelFor(entry.key)}</p>
                {broken ? (
                  <p className="flex items-center gap-1 text-sm text-amber-600">
                    <AlertTriangle className="h-3 w-3" />
                    {t("connections.accounts.authExpired", "Authorization expired — reconnect to keep posting")}
                  </p>
                ) : connected ? (
                  <p className="flex items-center gap-1 text-sm text-green-600">
                    <Check className="h-3 w-3" />
                    {accountName(entry)}
                  </p>
                ) : (
                  <p className="truncate text-sm text-muted-foreground">
                    {configured ? t("connections.accounts.notConnected", "Not connected") : t("connections.accounts.comingSoon", "Coming soon")}
                  </p>
                )}
              </div>
            </div>

            {broken ? (
              <div className="flex items-center gap-2">
                <Button size="sm" className="shrink-0" disabled={isBusy} onClick={() => handleConnect(entry)}>
                  {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                  <span className="ml-1">{t("connections.accounts.reconnect", "Reconnect")}</span>
                </Button>
                {mode === "settings" && (
                  <Button variant="outline" size="sm" disabled={isBusy} onClick={() => handleDisconnect(entry)}>
                    <XIcon className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ) : connected ? (
              mode === "settings" ? (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => handleDisconnect(entry)}
                >
                  {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <XIcon className="h-4 w-4" />}
                  <span className="ml-1">{t("connections.accounts.disconnect", "Disconnect")}</span>
                </Button>
              ) : (
                <span className="flex items-center gap-1 text-sm font-medium text-green-600">
                  <Check className="h-4 w-4" /> {t("connections.accounts.connected", "Connected")}
                </span>
              )
            ) : configured ? (
              <div className="flex shrink-0 flex-col items-end gap-1">
                <Button
                  size="sm"
                  disabled={isBusy}
                  onClick={() => handleConnect(entry)}
                >
                  {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : t("connections.accounts.connect", "Connect")}
                </Button>
                <ConnectNote />
              </div>
            ) : null}
          </div>
        );
      })}

      {/* Beehiiv — API-key connection (not OAuth). Clicking Connect prompts for
          the key, which is validated + stored encrypted server-side. */}
      <div className="rounded-lg border p-3">
        <BeehiivIntegration />
      </div>

      <TelegramConnectDialog open={telegramOpen} onOpenChange={setTelegramOpen} onConnected={handleTelegramConnected} />

      {/* Bluesky connects with a handle + app password, not OAuth. */}
      <Dialog open={blueskyOpen} onOpenChange={setBlueskyOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("connections.bluesky.title", "Connect Bluesky")}</DialogTitle>
            <DialogDescription>
              {t("connections.bluesky.description", "Enter your handle and an app password. Create one under Settings\u00a0→\u00a0Privacy and security\u00a0→\u00a0App passwords on bsky.app — never your main account password.")}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              placeholder="you.bsky.social"
              value={blueskyId}
              onChange={(e) => setBlueskyId(e.target.value)}
              autoFocus
            />
            <Input
              placeholder={t("connections.bluesky.passwordPlaceholder", "app password (xxxx-xxxx-xxxx-xxxx)")}
              type="password"
              value={blueskyPassword}
              onChange={(e) => setBlueskyPassword(e.target.value)}
            />
            <ConnectNote />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBlueskyOpen(false)}>{t("connections.bluesky.cancel", "Cancel")}</Button>
            <Button disabled={busyKey === "bluesky"} onClick={handleBlueskyConnect}>
              {busyKey === "bluesky" ? <Loader2 className="h-4 w-4 animate-spin" /> : t("connections.bluesky.connect", "Connect")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ConnectAccounts;
