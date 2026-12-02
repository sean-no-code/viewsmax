// "Preview" in the builder header: the phone mock in a modal.
import { useTranslation } from "react-i18next";
import { Modal } from "@/components/analytics/Modal";
import type { AutomationAccount } from "@/lib/api-service";
import type { AutomationDraft, TriggerDraft } from "@/lib/automations";
import { PhonePreview } from "./PhonePreview";

export function PhonePreviewModal({ draft, trigger, account, onClose }: { draft: AutomationDraft; trigger?: TriggerDraft | null; account: AutomationAccount | null; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <Modal title={t("automations.builder.preview", "Preview")} sub={t("automations.builder.previewSub", "What people will see on Instagram.")} onClose={onClose} width={420}>
      <PhonePreview draft={draft} trigger={trigger} account={account} />
    </Modal>
  );
}
