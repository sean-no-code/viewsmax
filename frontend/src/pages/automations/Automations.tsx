// Automations index — Instagram comment / story-reply / DM auto-responders.
// Lists every automation with status, its triggers, runs, CTR and last
// modified; "New Automation" picks the account and opens the flow builder.
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { CARD, Btn, Chip, Icon, SectionHead } from "@/components/analytics/primitives";
import { Empty } from "@/components/analytics/shared";
import { FiltersPanel, useUrlFilters, matchesText, matchesMulti, type FilterField } from "@/components/analytics/FiltersPanel";
import { PAvatar } from "@/components/post/composer";
import { viewsMaxApi, type Automation, type AutomationListResponse } from "@/lib/api-service";
import { formatCtr, timeAgo, TRIGGER_META } from "@/lib/automations";
import { AccountPickerModal } from "@/components/automations/AccountPickerModal";
import { ReconnectInstagramNotice } from "@/components/automations/ReconnectInstagramNotice";
import { Notice, StatusPill } from "@/components/automations/ui";

const MONO: React.CSSProperties = { fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--ink-on-paper-3)" };

function Row({ a, onToggle, onDelete, busy }: { a: Automation; onToggle: () => void; onDelete: () => void; busy: boolean }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const live = a.status === "live";
  const enabled = a.triggers.filter((x) => x.enabled);
  const shown = a.triggers.slice(0, 3);
  return (
    <div style={{ ...CARD, padding: "16px 18px", display: "grid", gridTemplateColumns: "minmax(0,1fr) 70px 70px 120px auto", gap: 14, alignItems: "center" }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }} onClick={() => navigate(`/dashboard/automations/${a.id}`)}>
          <StatusPill status={a.status} />
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 16, color: "var(--ink-on-paper-1)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.name}</span>
          {a.needs_reconnect && <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--vm-red)" }}>{t("automations.list.reconnectNeeded", "Reconnect needed")}</span>}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
          <PAvatar id="instagram" size={18} avatarUrl={a.social_account?.avatar_url ?? null} />
          {a.triggers.length === 0 ? (
            <span style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--ink-on-paper-3)" }}>{t("automations.list.noTriggers", "No triggers yet")}</span>
          ) : (
            <>
              {shown.map((x) => <Chip key={x.id} tone={x.enabled ? "aqua" : "tag"}>{TRIGGER_META[x.trigger_type].short}</Chip>)}
              {a.triggers.length > 3 && <Chip tone="tag">+{a.triggers.length - 3}</Chip>}
              <span style={{ fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--ink-on-paper-2)" }}>
                {a.triggers.length === 1 ? a.trigger_summary : t("automations.list.triggersOn", "{{on}} of {{total}} triggers on", { on: enabled.length, total: a.triggers.length })}
              </span>
            </>
          )}
        </div>
        {a.last_error && <div style={{ ...MONO, color: "var(--vm-red)", marginTop: 6 }}>{a.last_error}</div>}
      </div>
      <div style={{ textAlign: "right" }}><div style={MONO}>{t("automations.list.runs", "Runs")}</div><div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 16 }}>{a.stats.runs}</div></div>
      <div style={{ textAlign: "right" }}><div style={MONO}>CTR</div><div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 16 }}>{formatCtr(a.stats)}</div></div>
      <div style={{ textAlign: "right" }}><div style={MONO}>{t("automations.list.modified", "Modified")}</div><div style={{ fontFamily: "var(--font-body)", fontSize: 13 }}>{timeAgo(a.updated_at)}</div></div>
      <div style={{ display: "flex", gap: 6 }}>
        <Btn kind="ghost" size="sm" icon="edit" onClick={() => navigate(`/dashboard/automations/${a.id}`)}>{t("common.edit", "Edit")}</Btn>
        <Btn kind={live ? "ghost" : "aqua"} size="sm" icon={live ? "x" : "zap"} onClick={busy ? undefined : onToggle}>{live ? t("automations.builder.stop", "Stop") : t("automations.builder.goLive", "Go live")}</Btn>
        <Btn kind="ghost" size="sm" icon="trash-2" onClick={busy ? undefined : onDelete}>{t("common.delete", "Delete")}</Btn>
      </div>
    </div>
  );
}

export default function Automations() {
  const { t } = useTranslation();
  const [data, setData] = useState<AutomationListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [picker, setPicker] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [needsReconnect, setNeedsReconnect] = useState(false);

  const load = useCallback(async () => {
    const [res, accounts] = await Promise.all([viewsMaxApi.getAutomations(), viewsMaxApi.getAutomationAccounts()]);
    if (res.success && res.data) setData(res.data);
    else toast.error(res.error || t("automations.errors.load", "Couldn't load automations."));
    if (accounts.success && accounts.data) {
      const list = accounts.data.accounts;
      setNeedsReconnect(list.length > 0 && !list.some((a) => a.can_automate));
    }
    setLoading(false);
  }, [t]);
  useEffect(() => { void load(); }, [load]);

  const all = useMemo(() => data?.automations ?? [], [data]);
  const filterFields = useMemo<FilterField[]>(() => [
    { kind: "text", key: "q", label: t("automations.list.filterName", "Name"), placeholder: t("automations.list.searchPlaceholder", "Search all automations…"), suggestions: all.map((a) => a.name) },
    { kind: "multi", key: "trigger", label: t("automations.list.filterTrigger", "Trigger"), options: (["comment", "story_reply", "dm"] as const).map((x) => ({ value: x, label: TRIGGER_META[x].label })) },
    { kind: "multi", key: "status", label: t("automations.list.filterStatus", "Status"), options: [{ value: "live", label: "Live" }, { value: "stopped", label: "Stopped" }] },
  ], [all, t]);
  const filters = useUrlFilters(filterFields);
  const rows = useMemo(() => {
    const v = filters.values;
    return all.filter((a) => matchesText(a.name, v.q) && matchesMulti(a.triggers.map((x) => x.trigger_type), v.trigger) && matchesMulti(a.status, v.status));
  }, [all, filters.values]);

  const atCap = data?.limit != null && (data?.used ?? 0) >= data.limit;

  const toggle = async (a: Automation) => {
    setBusyId(a.id);
    const res = a.status === "live" ? await viewsMaxApi.stopAutomation(a.id) : await viewsMaxApi.startAutomation(a.id);
    setBusyId(null);
    if (!res.success) {
      toast.error(res.error || t("automations.errors.update", "Couldn't update the automation."));
      if (res.code === "reconnect_required") setNeedsReconnect(true);
      return;
    }
    toast.success(res.data?.status === "live" ? t("automations.toast.live", "Automation is live.") : t("automations.toast.stopped", "Automation stopped."));
    void load();
  };

  const remove = async (a: Automation) => {
    if (!window.confirm(t("automations.confirmDelete", 'Delete "{{name}}"? Its run history is kept.', { name: a.name }))) return;
    setBusyId(a.id);
    const res = await viewsMaxApi.deleteAutomation(a.id);
    setBusyId(null);
    if (!res.success) { toast.error(res.error || t("automations.errors.delete", "Couldn't delete the automation.")); return; }
    toast.success(t("automations.toast.deleted", "Automation deleted."));
    void load();
  };

  return (
    <div style={{ margin: "-24px", padding: 24, background: "var(--paper-1)", minHeight: "calc(100vh - 4rem)" }}>
      <div style={{ maxWidth: 1080, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
        <SectionHead eyebrow={t("automations.eyebrow", "AUTOMATIONS")} title={t("automations.list.title", "My Automations")}
          right={atCap ? (
            <span title={t("automations.list.capReached", "You've reached your plan's limit of {{count}} automations.", { count: data?.limit ?? 0 })}>
              <Btn kind="ghost" icon="plus" onClick={() => window.location.assign("/dashboard/billing")}>{t("automations.list.upgrade", "Upgrade to add more")}</Btn>
            </span>
          ) : (
            <Btn icon="plus" onClick={() => setPicker(true)}>{t("automations.list.new", "New Automation")}</Btn>
          )} />
        <p style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--ink-on-paper-2)", margin: 0, lineHeight: 1.5 }}>
          {t("automations.list.blurb", "Reply to comments, story replies and DMs on autopilot — and send the link they asked for as a tracked DM.")}
          {data?.limit != null && <span style={{ ...MONO, marginLeft: 8 }}>{data.used} / {data.limit} {t("automations.list.used", "used")}</span>}
        </p>

        {data && !data.enabled && <Notice tone="info">{t("automations.list.disabled", "Instagram automations aren't switched on for this server yet. They go live once Meta has approved the comments & messages permissions.")}</Notice>}
        {needsReconnect && <ReconnectInstagramNotice onReconnected={load} />}

        {loading ? (
          <div style={{ ...CARD, padding: 32, textAlign: "center", color: "var(--ink-on-paper-3)", fontFamily: "var(--font-body)", fontSize: 13.5 }}>{t("common.loading", "Loading…")}</div>
        ) : all.length === 0 ? (
          <div style={{ ...CARD, padding: 48, textAlign: "center" }}>
            <Icon name="workflow" size={28} stroke="var(--vm-volt-deep)" />
            <Empty label={t("automations.list.empty", "No automations yet. Create one to auto-reply to comments, story replies or DMs.")} />
            <Btn icon="plus" onClick={() => setPicker(true)}>{t("automations.list.new", "New Automation")}</Btn>
          </div>
        ) : (
          <>
            <FiltersPanel fields={filterFields} filters={filters} />
            {rows.length === 0 ? (
              <div style={{ ...CARD, padding: 48 }}><Empty label={t("automations.list.noMatch", "No automations match your filters.")} /></div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {rows.map((a) => <Row key={a.id} a={a} busy={busyId === a.id} onToggle={() => toggle(a)} onDelete={() => remove(a)} />)}
              </div>
            )}
          </>
        )}
      </div>
      {picker && <AccountPickerModal onClose={() => setPicker(false)} />}
    </div>
  );
}
