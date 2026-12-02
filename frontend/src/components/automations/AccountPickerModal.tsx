// "New Automation" → pick the Instagram account, then open the builder.
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Btn, SearchSelect } from "@/components/analytics/primitives";
import { Modal } from "@/components/analytics/Modal";
import { viewsMaxApi, type AutomationAccount } from "@/lib/api-service";
import { ReconnectInstagramNotice } from "./ReconnectInstagramNotice";
import { HINT } from "./ui";

export function AccountPickerModal({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState<AutomationAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [accountId, setAccountId] = useState<string>("");

  const load = useCallback(async () => {
    setLoading(true);
    const res = await viewsMaxApi.getAutomationAccounts();
    setLoading(false);
    if (res.success && res.data) {
      setAccounts(res.data.accounts);
      const first = res.data.accounts.find((a) => a.can_automate) ?? res.data.accounts[0];
      if (first) setAccountId((current) => current || String(first.id));
    } else toast.error(res.error || t("automations.errors.accounts", "Couldn't load your Instagram accounts."));
  }, [t]);
  useEffect(() => { void load(); }, [load]);

  const account = accounts.find((a) => String(a.id) === accountId) ?? null;

  return (
    <Modal title={t("automations.new.title", "New automation")} sub={t("automations.new.sub", "Which Instagram account should it run on?")} onClose={onClose} width={520}>
      <div style={{ fontFamily: "var(--font-body)", fontWeight: 600, fontSize: 12.5, color: "var(--ink-on-paper-1)", marginBottom: 7 }}>{t("automations.new.account", "Instagram account")}</div>
      {!loading && accounts.length === 0 ? (
        <div style={{ ...HINT, marginBottom: 12 }}>{t("automations.new.noAccounts", "No Instagram account connected yet. Connect one on the Connections page first.")}</div>
      ) : (
        <SearchSelect
          options={accounts.map((a) => ({ id: String(a.id), label: `@${a.username ?? a.name ?? a.id}${a.can_automate ? "" : ` · ${t("automations.new.needsReconnect", "needs reconnect")}`}` }))}
          value={accountId}
          onChange={setAccountId}
          loading={loading}
          placeholder={t("automations.new.chooseAccount", "Choose an account")}
        />
      )}
      {account && !account.can_automate && <div style={{ marginTop: 12 }}><ReconnectInstagramNotice compact onReconnected={load} /></div>}

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18 }}>
        <Btn kind="ghost" onClick={onClose}>{t("common.cancel", "Cancel")}</Btn>
        <Btn icon="arrow-right" onClick={() => {
          if (!account) { toast.error(t("automations.new.pickOne", "Choose an Instagram account.")); return; }
          navigate(`/dashboard/automations/new?account=${account.id}`);
        }}>{t("automations.new.continue", "Continue")}</Btn>
      </div>
    </Modal>
  );
}
