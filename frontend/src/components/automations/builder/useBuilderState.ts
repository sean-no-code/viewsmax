// Reducer for the flow builder: the draft being edited, which left panel is
// open, the last-saved snapshot (for Saved / Unsaved) and the server copy.
import { useReducer } from "react";
import type { Automation } from "@/lib/api-service";
import { draftFromAutomation, emptyDraft, emptyTrigger, newTriggerKey, snapshotOf, type AutomationDraft, type PanelMode, type TriggerDraft } from "@/lib/automations";
import type { BuilderAction } from "./BuilderContext";

export interface BuilderState {
  draft: AutomationDraft;
  panel: PanelMode;
  snapshot: string | null;
  automation: Automation | null;
}

type StateAction =
  | BuilderAction
  | { type: "load"; automation: Automation; panel?: PanelMode }
  | { type: "start"; draft: AutomationDraft; panel: PanelMode }
  | { type: "saved"; automation: Automation };

function panelAfterSave(panel: PanelMode, before: TriggerDraft[], after: TriggerDraft[]): PanelMode {
  if (panel.kind !== "trigger") return panel;
  const index = before.findIndex((t) => t.key === panel.key);
  const next = index >= 0 ? after[index] : null;
  return next ? { kind: "trigger", key: next.key } : { kind: "triggers" };
}

export function builderReducer(state: BuilderState, action: StateAction): BuilderState {
  switch (action.type) {
    case "start":
      return { draft: action.draft, panel: action.panel, snapshot: null, automation: null };
    case "load": {
      const draft = draftFromAutomation(action.automation);
      return { draft, panel: action.panel ?? state.panel, snapshot: snapshotOf(draft), automation: action.automation };
    }
    case "saved": {
      const draft = draftFromAutomation(action.automation);
      return { draft, panel: panelAfterSave(state.panel, state.draft.triggers, draft.triggers), snapshot: snapshotOf(draft), automation: action.automation };
    }
    case "patch":
      return { ...state, draft: { ...state.draft, ...action.patch } };
    case "addTrigger": {
      const trigger = { ...emptyTrigger(action.trigger_type), key: action.key ?? newTriggerKey() };
      return { ...state, draft: { ...state.draft, triggers: [...state.draft.triggers, trigger] }, panel: { kind: "trigger", key: trigger.key } };
    }
    case "patchTrigger":
      return { ...state, draft: { ...state.draft, triggers: state.draft.triggers.map((t) => (t.key === action.key ? { ...t, ...action.patch } : t)) } };
    case "removeTrigger": {
      const triggers = state.draft.triggers.filter((t) => t.key !== action.key);
      const panel: PanelMode = state.panel.kind === "trigger" && state.panel.key === action.key ? { kind: "triggers" } : state.panel;
      return { ...state, draft: { ...state.draft, triggers }, panel };
    }
    case "duplicateTrigger": {
      const source = state.draft.triggers.find((t) => t.key === action.key);
      if (!source) return state;
      const copy: TriggerDraft = { ...source, key: newTriggerKey(), id: null, stats: null, serverLabel: null, label: source.label ? `${source.label} copy` : "" };
      const index = state.draft.triggers.indexOf(source);
      const triggers = [...state.draft.triggers.slice(0, index + 1), copy, ...state.draft.triggers.slice(index + 1)];
      return { ...state, draft: { ...state.draft, triggers }, panel: { kind: "trigger", key: copy.key } };
    }
    case "setPanel":
      return { ...state, panel: action.panel };
    default:
      return state;
  }
}

export function useBuilderState(accountId: number | null, isNew: boolean) {
  return useReducer(builderReducer, null, (): BuilderState => ({
    draft: emptyDraft(accountId),
    panel: isNew ? { kind: "trigger-type" } : { kind: "closed" },
    snapshot: null,
    automation: null,
  }));
}
