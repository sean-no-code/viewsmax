// The flow builder (new + edit): header, slide-out left panel, canvas.
// State lives in useBuilderState; this page owns loading, saving, go live /
// stop / delete, the post picker and the preview modal.
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { viewsMaxApi, type AutomationAccount } from "@/lib/api-service";
import { draftToPayload, emptyDraft, goLiveBlockers, hasErrors, isDirty, validateDraft, type PanelMode } from "@/lib/automations";
import { BuilderContext, type BuilderAction } from "@/components/automations/builder/BuilderContext";
import { useBuilderState } from "@/components/automations/builder/useBuilderState";
import { BuilderHeader } from "@/components/automations/builder/BuilderHeader";
import { LeftPanel } from "@/components/automations/builder/LeftPanel";
import { FlowCanvas } from "@/components/automations/builder/FlowCanvas";
import { PhonePreviewModal } from "@/components/automations/PhonePreviewModal";
import { PostPickerModal } from "@/components/automations/PostPickerModal";
import { ReconnectInstagramNotice } from "@/components/automations/ReconnectInstagramNotice";
import { RunsTable } from "@/components/automations/RunsTable";
import { HINT } from "@/components/automations/ui";

export default function AutomationBuilder() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const editing = id ? Number(id) : null;
  const accountParam = params.get("account") ? Number(params.get("account")) : null;

  const [state, dispatch] = useBuilderState(accountParam, !editing);
  const [accounts, setAccounts] = useState<AutomationAccount[]>([]);
  const [loading, setLoading] = useState(!!editing);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const [showRuns, setShowRuns] = useState(false);

  const loadAccounts = useCallback(async () => {
    const res = await viewsMaxApi.getAutomationAccounts();
    if (res.success && res.data) setAccounts(res.data.accounts);
  }, []);

  useEffect(() => {
    void loadAccounts();
    if (!editing) return;
    let cancelled = false;
    viewsMaxApi.getAutomation(editing).then((res) => {
      if (cancelled) return;
      if (res.success && res.data) dispatch({ type: "load", automation: res.data, panel: { kind: "closed" } });
      else { toast.error(res.error || t("automations.errors.notFound", "Automation not found.")); navigate("/dashboard/automations"); }
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [editing, loadAccounts, navigate, dispatch, t]);

  // A new builder opened without an account (deep link) falls back to the first usable one.
  useEffect(() => {
    if (editing || state.draft.social_account_id || accounts.length === 0) return;
    const first = accounts.find((a) => a.can_automate) ?? accounts[0];
    dispatch({ type: "patch", patch: { social_account_id: first.id } });
  }, [accounts, editing, state.draft.social_account_id, dispatch]);

  const { draft, panel, automation, snapshot } = state;
  const account = useMemo(() => accounts.find((a) => a.id === draft.social_account_id) ?? automation?.social_account ?? null, [accounts, draft.social_account_id, automation]);
  const errors = useMemo(() => validateDraft(draft), [draft]);
  const dirty = isDirty(draft, snapshot);
  const live = automation?.status === "live";

  const openFirstProblem = (): boolean => {
    if (errors.general.length) { toast.error(errors.general[0]); return true; }
    const badTrigger = draft.triggers.find((x) => errors.triggers[x.key]);
    if (badTrigger) { dispatch({ type: "setPanel", panel: { kind: "trigger", key: badTrigger.key } }); toast.error(errors.triggers[badTrigger.key][0]); return true; }
    if (errors.message.length) { dispatch({ type: "setPanel", panel: { kind: "message" } }); toast.error(errors.message[0]); return true; }
    return false;
  };

  const save = async (): Promise<number | null> => {
    if (hasErrors(errors) && openFirstProblem()) return null;
    setSaving(true);
    const payload = draftToPayload(draft);
    const res = automation ? await viewsMaxApi.updateAutomation(automation.id, payload) : await viewsMaxApi.createAutomation(payload);
    setSaving(false);
    if (!res.success || !res.data) {
      toast.error(res.error || t("automations.errors.save", "Couldn't save the automation."));
      if (res.code === "trigger_invalid" && typeof res.trigger_index === "number") {
        const bad = draft.triggers[res.trigger_index];
        if (bad) dispatch({ type: "setPanel", panel: { kind: "trigger", key: bad.key } });
      }
      if (res.code === "reconnect_required") void loadAccounts();
      return null;
    }
    dispatch({ type: "saved", automation: res.data });
    if (!automation) navigate(`/dashboard/automations/${res.data.id}`, { replace: true });
    return res.data.id;
  };

  const goLive = async () => {
    const blockers = goLiveBlockers(draft);
    if (blockers.length) {
      toast.error(blockers[0]);
      dispatch({ type: "setPanel", panel: draft.triggers.some((x) => x.enabled) ? { kind: "message" } : (draft.triggers.length ? { kind: "triggers" } : { kind: "trigger-type" }) });
      return;
    }
    const savedId = dirty || !automation ? await save() : automation.id;
    if (!savedId) return;
    setSaving(true);
    const res = await viewsMaxApi.startAutomation(savedId);
    setSaving(false);
    if (!res.success || !res.data) {
      toast.error(res.error || t("automations.errors.start", "Couldn't start the automation."));
      if (res.code === "reconnect_required") void loadAccounts();
      if (res.code === "not_ready") dispatch({ type: "setPanel", panel: { kind: "triggers" } });
      return;
    }
    dispatch({ type: "saved", automation: res.data });
    toast.success(t("automations.toast.live", "Automation is live."));
  };

  const stop = async () => {
    if (!automation) return;
    const res = await viewsMaxApi.stopAutomation(automation.id);
    if (!res.success || !res.data) { toast.error(res.error || t("automations.errors.stop", "Couldn't stop the automation.")); return; }
    dispatch({ type: "saved", automation: res.data });
    toast.success(t("automations.toast.stopped", "Automation stopped."));
  };

  const remove = async () => {
    if (!automation) return;
    if (!window.confirm(t("automations.confirmDelete", 'Delete "{{name}}"? Its run history is kept.', { name: automation.name }))) return;
    const res = await viewsMaxApi.deleteAutomation(automation.id);
    if (!res.success) { toast.error(res.error || t("automations.errors.delete", "Couldn't delete the automation.")); return; }
    toast.success(t("automations.toast.deleted", "Automation deleted."));
    navigate("/dashboard/automations");
  };

  const ctxDispatch = useCallback((action: BuilderAction) => dispatch(action), [dispatch]);
  const pickPosts = useCallback((key: string) => setPickerFor(key), []);
  const ctx = useMemo(() => ({ draft, panel: panel as PanelMode, errors, account, live: !!live, dispatch: ctxDispatch, pickPosts }), [draft, panel, errors, account, live, ctxDispatch, pickPosts]);

  if (loading) return <div style={{ padding: 32, color: "var(--ink-on-paper-3)", fontFamily: "var(--font-body)" }}>{t("common.loading", "Loading…")}</div>;

  const pickerTrigger = pickerFor ? draft.triggers.find((x) => x.key === pickerFor) ?? null : null;
  const previewTrigger = panel.kind === "trigger" ? draft.triggers.find((x) => x.key === panel.key) ?? null : null;

  return (
    <BuilderContext.Provider value={ctx}>
      <div data-testid="automation-builder" style={{ margin: "-24px", height: "calc(100vh - 4rem)", display: "flex", flexDirection: "column", background: "var(--paper-1)", overflow: "hidden" }}>
        <BuilderHeader
          name={draft.name} status={automation?.status ?? null} dirty={dirty} saving={saving} canDelete={!!automation}
          onRename={(name) => dispatch({ type: "patch", patch: { name } })}
          onPreview={() => setPreview(true)} onSave={() => void save()} onGoLive={() => void goLive()} onStop={() => void stop()} onDelete={() => void remove()}
        />
        {account && !account.can_automate && <div style={{ padding: "10px 20px 0" }}><ReconnectInstagramNotice onReconnected={loadAccounts} /></div>}
        {automation?.last_error && <div style={{ ...HINT, color: "var(--vm-red)", padding: "8px 20px 0" }}>{automation.last_error}</div>}

        <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
          <LeftPanel />
          <FlowCanvas />
        </div>

        {automation && (
          <div style={{ borderTop: "1px solid var(--line-1)", background: "var(--paper-0)", flexShrink: 0 }}>
            <button type="button" onClick={() => setShowRuns((v) => !v)} style={{ width: "100%", textAlign: "left", padding: "10px 20px", border: "none", background: "transparent", cursor: "pointer", fontFamily: "var(--font-body)", fontSize: 13, color: "var(--ink-on-paper-2)" }}>
              {showRuns ? "▾" : "▸"} {t("automations.builder.activity", "Activity")} · {t("automations.builder.activitySummary", "{{runs}} runs · {{dms}} DMs · {{clicks}} clicks", { runs: automation.stats.runs, dms: automation.stats.dms_sent, clicks: automation.stats.clicked })}
            </button>
            {showRuns && <div style={{ padding: "0 20px 16px", maxHeight: 280, overflowY: "auto" }}><RunsTable automationId={automation.id} /></div>}
          </div>
        )}
      </div>

      {preview && <PhonePreviewModal draft={draft} trigger={previewTrigger} account={account} onClose={() => setPreview(false)} />}
      {pickerTrigger && draft.social_account_id && (
        <PostPickerModal accountId={draft.social_account_id} selected={pickerTrigger.posts} onClose={() => setPickerFor(null)}
          onSave={(posts) => dispatch({ type: "patchTrigger", key: pickerTrigger.key, patch: { posts } })} onReconnect={loadAccounts} />
      )}
    </BuilderContext.Provider>
  );
}
