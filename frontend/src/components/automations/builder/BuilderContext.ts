// The builder's shared state: canvas nodes and the left panel both read the
// draft and dispatch through this context, so nothing lives in node.data.
import { createContext, useContext } from "react";
import type { AutomationAccount, AutomationTrigger } from "@/lib/api-service";
import type { AutomationDraft, DraftErrors, PanelMode, TriggerDraft } from "@/lib/automations";

export type BuilderAction =
  | { type: "patch"; patch: Partial<AutomationDraft> }
  | { type: "addTrigger"; trigger_type: AutomationTrigger; key?: string }
  | { type: "patchTrigger"; key: string; patch: Partial<TriggerDraft> }
  | { type: "removeTrigger"; key: string }
  | { type: "duplicateTrigger"; key: string }
  | { type: "setPanel"; panel: PanelMode };

export interface BuilderContextValue {
  draft: AutomationDraft;
  panel: PanelMode;
  errors: DraftErrors;
  account: AutomationAccount | null;
  live: boolean;
  dispatch: (action: BuilderAction) => void;
  /** Open the post picker for a trigger (lives in the page so it can overlay everything). */
  pickPosts: (key: string) => void;
}

export const BuilderContext = createContext<BuilderContextValue | null>(null);

export function useBuilder(): BuilderContextValue {
  const ctx = useContext(BuilderContext);
  if (!ctx) throw new Error("useBuilder must be used inside the AutomationBuilder");
  return ctx;
}
