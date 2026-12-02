// Top bar of the builder: breadcrumb with the editable name, LIVE / STOPPED,
// Saved / Unsaved, Preview, Save, Go Live / Stop, and the overflow menu.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Btn, Icon } from "@/components/analytics/primitives";
import type { AutomationStatus } from "@/lib/api-service";
import { StatusPill } from "../ui";

export function BuilderHeader({ name, status, dirty, saving, canDelete, onRename, onPreview, onSave, onGoLive, onStop, onDelete }: {
  name: string; status: AutomationStatus | null; dirty: boolean; saving: boolean; canDelete: boolean;
  onRename: (name: string) => void; onPreview: () => void; onSave: () => void; onGoLive: () => void; onStop: () => void; onDelete: () => void;
}) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [menu, setMenu] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (editing) inputRef.current?.select(); }, [editing]);
  useEffect(() => {
    if (!menu) return;
    const onDoc = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [menu]);
  const live = status === "live";

  return (
    <header style={{ display: "flex", alignItems: "center", gap: 12, padding: "0 20px", height: 60, borderBottom: "1px solid var(--line-1)", background: "var(--paper-0)", fontFamily: "var(--font-body)", flexShrink: 0 }}>
      <nav style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, flex: 1 }}>
        <Link to="/dashboard/automations" style={{ color: "var(--ink-on-paper-2)", textDecoration: "none", fontSize: 14 }}>{t("automations.title", "Automations")}</Link>
        <Icon name="chevron-right" size={14} stroke="var(--ink-on-paper-3)" />
        {editing ? (
          <input ref={inputRef} data-testid="name-input" value={name} onChange={(e) => onRename(e.target.value)} onBlur={() => setEditing(false)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === "Escape") setEditing(false); }}
            style={{ fontFamily: "var(--font-body)", fontWeight: 600, fontSize: 15, color: "var(--ink-on-paper-1)", border: "1px solid var(--line-1)", borderRadius: 8, padding: "4px 8px", outline: "none", minWidth: 160 }} />
        ) : (
          <button type="button" data-testid="name-button" onClick={() => setEditing(true)} title={t("automations.builder.rename", "Rename")} style={{ display: "inline-flex", alignItems: "center", gap: 8, border: "none", background: "transparent", cursor: "text", padding: 0, fontFamily: "var(--font-body)", fontWeight: 600, fontSize: 15, color: "var(--ink-on-paper-1)", maxWidth: 320, overflow: "hidden" }}>
            <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name || t("automations.builder.untitled", "Untitled")}</span>
            <Icon name="pencil" size={13} stroke="var(--ink-on-paper-3)" />
          </button>
        )}
        {status && <StatusPill status={status} />}
      </nav>

      <span data-testid="save-state" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: dirty ? "var(--warn, #b45309)" : "var(--ink-on-paper-3)" }}>
        <Icon name={dirty ? "alert-circle" : "check"} size={14} stroke={dirty ? "var(--warn, #b45309)" : "var(--ink-on-paper-3)"} />
        {saving ? t("automations.builder.saving", "Saving…") : dirty ? t("automations.builder.unsaved", "Unsaved changes") : t("automations.builder.saved", "Saved")}
      </span>

      <Btn kind="ghost" icon="smartphone" onClick={onPreview}>{t("automations.builder.preview", "Preview")}</Btn>
      <Btn kind={dirty ? "aqua" : "ghost"} onClick={saving ? undefined : onSave}>{t("automations.builder.save", "Save")}</Btn>
      {live
        ? <Btn kind="dark" icon="x" onClick={saving ? undefined : onStop}>{t("automations.builder.stop", "Stop")}</Btn>
        : <Btn icon="zap" onClick={saving ? undefined : onGoLive}>{t("automations.builder.goLive", "Go Live")}</Btn>}

      <div ref={menuRef} style={{ position: "relative" }}>
        <button type="button" aria-label={t("automations.builder.moreActions", "More actions")} onClick={() => setMenu((v) => !v)} style={{ width: 36, height: 36, borderRadius: 10, border: "1px solid var(--line-1)", background: "var(--paper-0)", cursor: "pointer", display: "grid", placeItems: "center" }}>
          <Icon name="more-vertical" size={16} stroke="var(--ink-on-paper-2)" />
        </button>
        {menu && (
          <div style={{ position: "absolute", right: 0, top: 42, zIndex: 20, background: "var(--paper-0)", border: "1px solid var(--line-1)", borderRadius: 12, padding: 6, minWidth: 180, boxShadow: "0 20px 40px -24px rgba(10,10,12,.4)" }}>
            <button type="button" disabled={!canDelete} onClick={() => { setMenu(false); onDelete(); }} style={{ display: "block", width: "100%", textAlign: "left", padding: "9px 12px", border: "none", background: "transparent", cursor: canDelete ? "pointer" : "not-allowed", fontFamily: "var(--font-body)", fontSize: 13.5, color: canDelete ? "var(--vm-red)" : "var(--ink-on-paper-3)", borderRadius: 8 }}>
              {t("automations.builder.deleteAutomation", "Delete automation")}
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
