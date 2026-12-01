// Connections — connect the social accounts you publish to (YouTube, TikTok,
// Instagram). Wraps the existing ConnectAccounts flow in the ViewsMax shell.
// Agency staff and clients can't connect or group accounts (the agency's
// admins do): they see their brands' accounts, read only.
import { useTranslation } from "react-i18next";
import ConnectAccounts from "@/components/ConnectAccounts";
import BrandManager from "@/components/BrandManager";
import { SectionHead } from "@/components/analytics/primitives";
import { PAvatar, PMAP } from "@/components/post/composer";
import { useAccountDirectory } from "@/components/post/useAccountDirectory";
import { useAuth } from "@/hooks/useAuth";
import { isBrandRestricted } from "@/lib/access";

const panel = { background: "var(--paper-0)", border: "1px solid var(--line-1)", borderRadius: 18, padding: 20, boxShadow: "0 1px 2px rgba(10,10,12,.04)" } as const;

export default function Connections() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const readOnly = isBrandRestricted(user);

  return (
    <div style={{ margin: "-24px", padding: 24, background: "var(--paper-1)", minHeight: "calc(100vh - 4rem)" }}>
      <div style={{ maxWidth: 960, margin: "0 auto", display: "flex", flexDirection: "column", gap: 18 }}>
        <SectionHead eyebrow={t("connections.page.accountsEyebrow", "ACCOUNTS")} title={t("connections.page.title", "Connections.")} />
        <p style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--ink-on-paper-2)", margin: 0, lineHeight: 1.5 }}>
          {readOnly
            ? t("connections.page.introReadOnly", "The accounts of the brands you work on. Your agency's admins connect and group them.")
            : t("connections.page.intro", "Connect the platforms you publish to. Once linked, they appear as targets in Create Post and as sources in Analytics.")}
        </p>
        <div style={panel}>
          {readOnly ? <BrandAccounts /> : <ConnectAccounts mode="settings" />}
        </div>
        {!readOnly && (
          <>
            <SectionHead eyebrow={t("connections.page.groupsEyebrow", "GROUPS")} title={t("connections.page.brandsTitle", "Brands.")} />
            <div style={panel}>
              <BrandManager />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** The accounts in scope (the API narrows them to the brand being worked in). */
function BrandAccounts() {
  const { t } = useTranslation();
  const { loading, accountsByPlatform, directory } = useAccountDirectory();

  if (loading) return <div style={{ fontSize: 13.5, color: "var(--ink-on-paper-3)" }}>{t("connections.page.loading", "Loading accounts…")}</div>;

  const entries = Object.values(accountsByPlatform).flat();
  // Legacy-store platforms (no social account rows) still show once each.
  const legacy = Object.values(directory).filter((d) => d.id === null && !accountsByPlatform[d.platform]?.length);
  const all = [...entries, ...legacy];

  if (all.length === 0) {
    return <div style={{ fontSize: 13.5, color: "var(--ink-on-paper-3)" }}>{t("connections.page.noBrandAccounts", "No accounts in your brands yet. Ask an agency admin to add them.")}</div>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {all.map((a, i) => (
        <div key={`${a.platform}-${a.id ?? i}`} style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <PAvatar id={a.platform} size={34} avatarUrl={a.avatarUrl} />
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{a.name ?? PMAP[a.platform]?.name ?? a.platform}</div>
            <div style={{ fontSize: 12.5, color: a.needsReconnect ? "var(--vm-red)" : "var(--ink-on-paper-3)" }}>
              {a.needsReconnect ? t("connections.page.needsReconnect", "Needs reconnecting by an admin") : PMAP[a.platform]?.name ?? a.platform}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
