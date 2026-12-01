// Settings → Report branding and Scheduled reports (agency admins). Reports
// are PDFs of the analytics pages, branded with the agency's name, logo and
// colour, emailed weekly or monthly for one brand or all of them.
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { agencyApi, REPORT_KEYS, type AgencyBranding, type ReportKey, type ReportSchedule, type ReportScheduleInput } from "@/lib/agency-api";

const ALL = "all";

export function useReportLabel() {
  const { t } = useTranslation();
  return (key: ReportKey) =>
    key === "profile" ? t("agency.reports.keys.profile", "Profile performance")
      : key === "posts" ? t("agency.reports.keys.posts", "Post performance")
      : key === "revenue" ? t("agency.reports.keys.revenue", "Revenue growth")
      : t("agency.reports.keys.youtube", "YouTube channels");
}

export default function AgencyReportSettings() {
  return (
    <>
      <BrandingCard />
      <SchedulesCard />
    </>
  );
}

function BrandingCard() {
  const { t } = useTranslation();
  const { refreshUser } = useAuth();
  const [branding, setBranding] = useState<AgencyBranding | null>(null);
  const [name, setName] = useState("");
  const [color, setColor] = useState("#E5322D");
  const [saving, setSaving] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void agencyApi.branding().then((r) => {
      if (!r.data) return;
      setBranding(r.data);
      setName(r.data.agency_name ?? "");
      setColor(r.data.accent_color);
    });
  }, []);

  const save = async (logo?: File) => {
    setSaving(true);
    const r = await agencyApi.saveBranding({ agency_name: name, accent_color: color, logo });
    setSaving(false);
    if (r.success && r.data) {
      setBranding(r.data);
      toast.success(t("agency.branding.saved", "Branding saved."));
      void refreshUser(); // the agency name shows in the header switcher and emails
    } else toast.error(r.error);
  };

  const removeLogo = async () => {
    const r = await agencyApi.deleteLogo();
    if (r.success && r.data) setBranding(r.data);
    else toast.error(r.error);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("agency.branding.title", "Report branding")}</CardTitle>
        <CardDescription>{t("agency.branding.description", "Your agency's name, logo and colour on reports and on emails to your team and clients.")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <div className="space-y-2">
            <Label htmlFor="agency-name">{t("agency.branding.name", "Agency name")}</Label>
            <Input id="agency-name" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="agency-color">{t("agency.branding.color", "Accent colour")}</Label>
            <div className="flex items-center gap-2">
              <input id="agency-color" type="color" value={color} onChange={(e) => setColor(e.target.value.toUpperCase())} className="h-10 w-12 cursor-pointer rounded border border-border bg-transparent" />
              <Input value={color} onChange={(e) => setColor(e.target.value)} className="w-28 font-mono" aria-label={t("agency.branding.colorHex", "Colour hex code")} />
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {branding?.logo_url
            ? <img src={branding.logo_url} alt={t("agency.branding.logoAlt", "Agency logo")} className="h-12 max-w-[180px] rounded border border-border object-contain p-1" />
            : <span className="text-sm text-muted-foreground">{t("agency.branding.noLogo", "No logo yet")}</span>}
          <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void save(f); e.target.value = ""; }} />
          <Button variant="outline" size="sm" onClick={() => fileInput.current?.click()} disabled={saving}>
            {branding?.logo_url ? t("agency.branding.replaceLogo", "Replace logo") : t("agency.branding.uploadLogo", "Upload logo")}
          </Button>
          {branding?.logo_url && <Button variant="ghost" size="sm" onClick={() => void removeLogo()}>{t("agency.branding.removeLogo", "Remove")}</Button>}
        </div>
        <Button onClick={() => void save()} disabled={saving}>{saving ? t("agency.branding.saving", "Saving…") : t("agency.branding.save", "Save branding")}</Button>
      </CardContent>
    </Card>
  );
}

function SchedulesCard() {
  const { t } = useTranslation();
  const reportLabel = useReportLabel();
  const [schedules, setSchedules] = useState<ReportSchedule[]>([]);
  const [editing, setEditing] = useState<ReportSchedule | "new" | null>(null);
  const [previewing, setPreviewing] = useState<number | null>(null);

  const load = () => void agencyApi.reportSchedules().then((r) => { if (r.data) setSchedules(r.data); });
  useEffect(load, []);

  const sendNow = async (s: ReportSchedule) => {
    const r = await agencyApi.sendReportNow(s.id);
    r.success ? toast.success(t("agency.reports.sent", "Report on its way to {{count}} recipient(s).", { count: s.recipients.length })) : toast.error(r.error);
  };

  const preview = async (s: ReportSchedule) => {
    setPreviewing(s.id);
    const r = await agencyApi.previewReport({ brand_id: s.brand?.id ?? null, reports: s.reports });
    setPreviewing(null);
    if (r.success && r.data) window.open(r.data, "_blank", "noopener");
    else toast.error(r.error);
  };

  const remove = async (s: ReportSchedule) => {
    const r = await agencyApi.deleteReportSchedule(s.id);
    if (r.success) setSchedules((list) => list.filter((x) => x.id !== s.id));
    else toast.error(r.error);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div className="space-y-1.5">
          <CardTitle>{t("agency.reports.title", "Scheduled reports")}</CardTitle>
          <CardDescription>{t("agency.reports.description", "Email a PDF of your analytics every week (the previous Monday to Sunday) or every month (the previous month).")}</CardDescription>
        </div>
        <Button onClick={() => setEditing("new")}>{t("agency.reports.add", "New schedule")}</Button>
      </CardHeader>
      <CardContent>
        {schedules.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("agency.reports.empty", "No scheduled reports yet.")}</p>
        ) : (
          <div className="divide-y divide-border">
            {schedules.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="font-medium">
                    {s.brand?.name ?? t("agency.switcher.all", "All brands")} · {s.frequency === "weekly" ? t("agency.reports.weekly", "Weekly") : t("agency.reports.monthly", "Monthly")}
                  </div>
                  <div className="truncate text-sm text-muted-foreground">
                    {s.reports.map(reportLabel).join(", ")} → {s.recipients.join(", ")}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {s.last_sent_at
                      ? t("agency.reports.lastSent", "Last sent {{date}}", { date: new Date(s.last_sent_at).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" }) })
                      : t("agency.reports.notSent", "Not sent yet")}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => void preview(s)} disabled={previewing === s.id}>
                    {previewing === s.id ? t("agency.reports.building", "Building…") : t("agency.reports.preview", "Preview")}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => void sendNow(s)}>{t("agency.reports.sendNow", "Send now")}</Button>
                  <Button variant="ghost" size="sm" onClick={() => setEditing(s)}>{t("agency.reports.edit", "Edit")}</Button>
                  <Button variant="ghost" size="sm" onClick={() => void remove(s)}>{t("agency.reports.delete", "Delete")}</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
      {editing && <ScheduleDialog schedule={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
    </Card>
  );
}

function ScheduleDialog({ schedule, onClose, onSaved }: { schedule: ReportSchedule | null; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const reportLabel = useReportLabel();
  const brands = user?.agency?.brands ?? [];
  const [brandId, setBrandId] = useState<string>(schedule?.brand ? String(schedule.brand.id) : ALL);
  const [frequency, setFrequency] = useState<ReportScheduleInput["frequency"]>(schedule?.frequency ?? "weekly");
  const [recipients, setRecipients] = useState((schedule?.recipients ?? []).join(", "));
  const [reports, setReports] = useState<ReportKey[]>(schedule?.reports ?? ["profile", "posts"]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = (k: ReportKey, on: boolean) => setReports((r) => (on ? [...new Set([...r, k])] : r.filter((x) => x !== k)));

  const save = async () => {
    setSaving(true);
    setError(null);
    const r = await agencyApi.saveReportSchedule(schedule?.id ?? null, {
      brand_id: brandId === ALL ? null : Number(brandId),
      frequency,
      recipients: recipients.split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean),
      reports: REPORT_KEYS.filter((k) => reports.includes(k)),
    });
    setSaving(false);
    if (r.success) { toast.success(t("agency.reports.saved", "Schedule saved.")); onSaved(); }
    else setError(r.error ?? t("agency.reports.saveFailed", "Couldn't save the schedule."));
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{schedule ? t("agency.reports.editTitle", "Edit scheduled report") : t("agency.reports.newTitle", "New scheduled report")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{t("agency.reports.brand", "Brand")}</Label>
              <Select value={brandId} onValueChange={setBrandId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>{t("agency.switcher.all", "All brands")}</SelectItem>
                  {brands.map((b) => <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("agency.reports.frequency", "Frequency")}</Label>
              <Select value={frequency} onValueChange={(v) => setFrequency(v as ReportScheduleInput["frequency"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="weekly">{t("agency.reports.weekly", "Weekly")}</SelectItem>
                  <SelectItem value="monthly">{t("agency.reports.monthly", "Monthly")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="report-recipients">{t("agency.reports.recipients", "Recipients")}</Label>
            <Input id="report-recipients" value={recipients} onChange={(e) => setRecipients(e.target.value)} placeholder="client@example.com, team@example.com" />
            <p className="text-xs text-muted-foreground">{t("agency.reports.recipientsHint", "Separate addresses with commas. Each person gets their own email.")}</p>
          </div>
          <div className="space-y-2">
            <Label>{t("agency.reports.include", "Include")}</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {REPORT_KEYS.map((k) => (
                <label key={k} className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox checked={reports.includes(k)} onCheckedChange={(v) => toggle(k, v === true)} />
                  {reportLabel(k)}
                </label>
              ))}
            </div>
          </div>
          {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{t("agency.reports.cancel", "Cancel")}</Button>
          <Button onClick={() => void save()} disabled={saving || reports.length === 0}>{saving ? t("agency.reports.saving", "Saving…") : t("agency.reports.save", "Save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
