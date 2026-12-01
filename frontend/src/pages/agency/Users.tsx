// Agency → Users: who works in the agency, with one role each (agency admin,
// agency staff or client) and the brands staff and clients may see. Agency
// admins only (AgencyAdminRoute). Filters, sort and page live in the URL and
// are applied server-side (GET /api/agency/members).
import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { AGENCY_ROLES, type AgencyRole } from "@/lib/access";
import { agencyApi, type AgencyMemberRow, type MemberPage, type MemberSort } from "@/lib/agency-api";
import { Btn, CARD, Chip, Icon, SectionHead } from "@/components/analytics/primitives";
import { Field, Modal } from "@/components/analytics/Modal";
import { FiltersPanel, useUrlFilters, type FilterField } from "@/components/analytics/FiltersPanel";

const inputStyle: CSSProperties = {
  width: "100%", fontFamily: "var(--font-body)", fontSize: 14, color: "var(--ink-on-paper-1)", background: "var(--paper-0)",
  border: "1px solid var(--line-2)", borderRadius: 10, padding: "10px 12px", outline: "none", boxSizing: "border-box",
};

const th: CSSProperties = {
  textAlign: "left", padding: "11px 14px", fontFamily: "var(--font-mono)", fontSize: 10.5, letterSpacing: ".06em",
  textTransform: "uppercase", fontWeight: 600, whiteSpace: "nowrap", userSelect: "none",
};

export function useRoleLabel() {
  const { t } = useTranslation();
  return (role: AgencyRole) =>
    role === "agency_admin" ? t("agency.roles.admin", "Agency admin")
      : role === "agency_staff" ? t("agency.roles.staff", "Agency staff")
      : t("agency.roles.client", "Client");
}

type Editing = { mode: "invite" } | { mode: "edit"; row: AgencyMemberRow } | null;

export default function AgencyUsers() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const roleLabel = useRoleLabel();
  const brands = useMemo(() => user?.agency?.brands ?? [], [user]);
  const [params, setParams] = useSearchParams();
  const [suggestions, setSuggestions] = useState<{ name: string[]; email: string[] }>({ name: [], email: [] });
  const [page, setPage] = useState<MemberPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Editing>(null);
  const [removing, setRemoving] = useState<AgencyMemberRow | null>(null);

  const fields: FilterField[] = useMemo(() => [
    { kind: "text", key: "name", label: t("agency.users.filters.name", "Name"), suggestions: suggestions.name },
    { kind: "text", key: "email", label: t("agency.users.filters.email", "Email"), suggestions: suggestions.email },
    { kind: "multi", key: "role", label: t("agency.users.filters.role", "Role"), options: AGENCY_ROLES.map((r) => ({ value: r, label: roleLabel(r) })) },
    { kind: "multi", key: "status", label: t("agency.users.filters.status", "Status"), options: [
      { value: "invited", label: t("agency.users.status.invited", "Invited") },
      { value: "active", label: t("agency.users.status.active", "Active") },
    ] },
    { kind: "multi", key: "brand", label: t("agency.users.filters.brand", "Brand"), options: brands.map((b) => ({ value: String(b.id), label: b.name })) },
    { kind: "daterange", key: "invited", label: t("agency.users.filters.invited", "Invited") },
  ], [t, roleLabel, brands, suggestions]);
  const filters = useUrlFilters(fields);
  const v = filters.values;

  const sort = (params.get("sort") as MemberSort) || "name";
  const dir = (params.get("dir") as "asc" | "desc") || "asc";
  const pageNo = Number(params.get("page") || 1);

  const setParam = (updates: Record<string, string | null>) =>
    setParams((p) => {
      const n = new URLSearchParams(p);
      Object.entries(updates).forEach(([k, val]) => (val ? n.set(k, val) : n.delete(k)));
      return n;
    }, { replace: true });

  const split = (s?: string) => (s ? s.split(",").filter(Boolean) : undefined);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await agencyApi.listMembers({
      name: v.name, email: v.email,
      role: split(v.role) as AgencyRole[] | undefined,
      status: split(v.status) as ("invited" | "active")[] | undefined,
      brand_id: split(v.brand)?.map(Number),
      invited_from: v.invited_from, invited_to: v.invited_to,
      sort, dir, page: pageNo,
    });
    setLoading(false);
    if (res.success && res.data) setPage(res.data);
    else toast.error(res.error ?? t("agency.users.loadFailed", "Couldn't load users"));
  }, [v.name, v.email, v.role, v.status, v.brand, v.invited_from, v.invited_to, sort, dir, pageNo, t]);

  useEffect(() => { void load(); }, [load]);

  // A filter change goes back to page 1.
  const filterKey = JSON.stringify(v);
  const [lastFilterKey, setLastFilterKey] = useState(filterKey);
  useEffect(() => {
    if (filterKey !== lastFilterKey) {
      setLastFilterKey(filterKey);
      if (pageNo !== 1) setParam({ page: null });
    }
  }, [filterKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Typeahead values for the name/email filters (debounced by the panel's input).
  useEffect(() => {
    let live = true;
    void Promise.all([agencyApi.suggestMembers("name", v.name ?? ""), agencyApi.suggestMembers("email", v.email ?? "")]).then(([n, e]) => {
      if (live) setSuggestions({ name: n.data ?? [], email: e.data ?? [] });
    });
    return () => { live = false; };
  }, [v.name, v.email]);

  const toggleSort = (key: MemberSort) =>
    setParam(key === sort ? { dir: dir === "asc" ? "desc" : "asc" } : { sort: key, dir: "asc" });

  const columns: { key?: MemberSort; head: string }[] = [
    { key: "name", head: t("agency.users.cols.name", "Name") },
    { key: "email", head: t("agency.users.cols.email", "Email") },
    { key: "role", head: t("agency.users.cols.role", "Role") },
    { head: t("agency.users.cols.brands", "Brands") },
    { key: "status", head: t("agency.users.cols.status", "Status") },
    { key: "invited_at", head: t("agency.users.cols.invited", "Invited") },
    { head: "" },
  ];

  const resend = async (row: AgencyMemberRow) => {
    const res = await agencyApi.resendInvite(row.id);
    res.success ? toast.success(t("agency.users.resent", "Invite sent again")) : toast.error(res.error);
  };

  const confirmRemove = async () => {
    if (!removing) return;
    const res = await agencyApi.removeMember(removing.id);
    setRemoving(null);
    if (res.success) { toast.success(t("agency.users.removed", "User removed")); void load(); }
    else toast.error(res.error);
  };

  const rows = page?.rows ?? [];
  const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" }) : "—");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <SectionHead eyebrow={t("agency.users.eyebrow", "Agency")} title={t("agency.users.title", "Users")}
        right={<Btn icon="plus" onClick={() => setEditing({ mode: "invite" })}>{t("agency.users.invite", "Invite user")}</Btn>} />

      <div style={{ ...CARD, overflow: "hidden" }}>
        <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--line-1)" }}>
          <FiltersPanel fields={fields} filters={filters} />
        </div>

        {page?.owner && (
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 18px", background: "var(--paper-1)", borderBottom: "1px solid var(--line-1)", fontSize: 13.5 }}>
            <Icon name="crown" size={15} stroke="var(--ink-on-paper-2)" />
            <span style={{ fontWeight: 700 }}>{page.owner.name}</span>
            <span style={{ color: "var(--ink-on-paper-3)" }}>{page.owner.email}</span>
            <Chip>{t("agency.users.owner", "Owner · all brands")}</Chip>
          </div>
        )}

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 860 }}>
            <thead>
              <tr>
                {columns.map((c, i) => {
                  const active = c.key && c.key === sort;
                  return (
                    <th key={i} onClick={c.key ? () => toggleSort(c.key!) : undefined} aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : undefined}
                      style={{ ...th, color: active ? "var(--ink-on-paper-1)" : "var(--ink-on-paper-3)", cursor: c.key ? "pointer" : "default" }}>
                      {c.head}{active ? (dir === "asc" ? " ↑" : " ↓") : ""}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} style={{ borderTop: "1px solid var(--paper-2)" }}>
                  <td style={{ padding: "13px 14px", fontWeight: 600 }}>{row.user.name}</td>
                  <td style={{ padding: "13px 14px", color: "var(--ink-on-paper-2)" }}>{row.user.email}</td>
                  <td style={{ padding: "13px 14px" }}>{roleLabel(row.role)}</td>
                  <td style={{ padding: "13px 14px", maxWidth: 260 }}>
                    {row.role === "agency_admin"
                      ? <span style={{ color: "var(--ink-on-paper-3)" }}>{t("agency.users.allBrands", "All brands")}</span>
                      : row.brands.length
                        ? <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{row.brands.map((b) => <Chip key={b.id}>{b.name}</Chip>)}</div>
                        : <span style={{ color: "var(--vm-red)" }}>{t("agency.users.noBrands", "No brands yet")}</span>}
                  </td>
                  <td style={{ padding: "13px 14px" }}>
                    <Chip tone={row.status === "active" ? "up" : "amber"}>
                      {row.status === "active" ? t("agency.users.status.active", "Active") : t("agency.users.status.invited", "Invited")}
                    </Chip>
                  </td>
                  <td style={{ padding: "13px 14px", fontFamily: "var(--font-mono)", fontSize: 12 }}>{date(row.invited_at)}</td>
                  <td style={{ padding: "13px 14px", whiteSpace: "nowrap", textAlign: "right" }}>
                    {row.status === "invited" && (
                      <button onClick={() => void resend(row)} style={linkBtn}>{t("agency.users.resend", "Resend invite")}</button>
                    )}
                    {row.user.id !== Number(user?.id) && (
                      <>
                        <button onClick={() => setEditing({ mode: "edit", row })} style={linkBtn}>{t("agency.users.edit", "Edit")}</button>
                        <button onClick={() => setRemoving(row)} style={{ ...linkBtn, color: "var(--vm-red)" }}>{t("agency.users.remove", "Remove")}</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && rows.length === 0 && (
          <div style={{ padding: "36px 18px", textAlign: "center", color: "var(--ink-on-paper-3)", fontSize: 14 }}>
            {filters.activeCount > 0
              ? t("agency.users.emptyFiltered", "No users match these filters.")
              : t("agency.users.empty", "No one else is in your agency yet. Invite your team and clients.")}
          </div>
        )}

        {page && page.meta.last_page > 1 && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 18px", borderTop: "1px solid var(--line-1)", fontSize: 13 }}>
            <span style={{ color: "var(--ink-on-paper-3)" }}>
              {t("agency.users.pageOf", "Page {{page}} of {{last}} · {{total}} users", { page: page.meta.page, last: page.meta.last_page, total: page.meta.total })}
            </span>
            <div style={{ display: "flex", gap: 8 }}>
              <Btn kind="ghost" size="sm" onClick={pageNo > 1 ? () => setParam({ page: String(pageNo - 1) }) : undefined}>{t("agency.users.prev", "Previous")}</Btn>
              <Btn kind="ghost" size="sm" onClick={pageNo < page.meta.last_page ? () => setParam({ page: String(pageNo + 1) }) : undefined}>{t("agency.users.next", "Next")}</Btn>
            </div>
          </div>
        )}
      </div>

      {editing && <MemberModal editing={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); void load(); }} />}

      {removing && (
        <Modal title={t("agency.users.removeTitle", "Remove {{name}}?", { name: removing.user.name })}
          sub={t("agency.users.removeSub", "They are signed out straight away and lose access to the agency. Their posts stay.")}
          onClose={() => setRemoving(null)} width={460}>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <Btn kind="ghost" onClick={() => setRemoving(null)}>{t("agency.users.cancel", "Cancel")}</Btn>
            <Btn onClick={() => void confirmRemove()}>{t("agency.users.removeConfirm", "Remove")}</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// A labelled block for a radio/chip group. Not Field: that renders a <label>,
// which would hand every click inside it to its first control.
function Group({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12, marginBottom: 7 }}>
        <span style={{ fontFamily: "var(--font-body)", fontWeight: 600, fontSize: 12.5, color: "var(--ink-on-paper-1)" }}>{label}</span>
        {hint && <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--ink-on-paper-3)" }}>{hint}</span>}
      </div>
      {children}
    </div>
  );
}

const linkBtn: CSSProperties = { background: "none", border: "none", color: "var(--ink-on-paper-1)", fontWeight: 600, fontSize: 13, cursor: "pointer", marginLeft: 12, fontFamily: "var(--font-body)" };

function MemberModal({ editing, onClose, onSaved }: { editing: NonNullable<Editing>; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const roleLabel = useRoleLabel();
  const brands = user?.agency?.brands ?? [];
  const row = editing.mode === "edit" ? editing.row : null;
  const [name, setName] = useState(row?.user.name ?? "");
  const [email, setEmail] = useState(row?.user.email ?? "");
  const [role, setRole] = useState<AgencyRole>(row?.role ?? "agency_staff");
  const [brandIds, setBrandIds] = useState<number[]>(row?.brands.map((b) => b.id) ?? []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleBrand = (id: number) => setBrandIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  const save = async () => {
    setSaving(true);
    setError(null);
    const brand_ids = role === "agency_admin" ? [] : brandIds;
    const res = row
      ? await agencyApi.updateMember(row.id, { role, brand_ids })
      : await agencyApi.inviteMember({ name, email, role, brand_ids });
    setSaving(false);
    if (!res.success) { setError(res.error ?? t("agency.users.saveFailed", "Couldn't save")); return; }
    toast.success(row ? t("agency.users.saved", "User updated") : t("agency.users.invited", "Invite sent to {{email}}", { email }));
    onSaved();
  };

  const roleHint: Record<AgencyRole, string> = {
    agency_admin: t("agency.users.roleHint.admin", "Everything: all brands, users, connections, approvals, reports."),
    agency_staff: t("agency.users.roleHint.staff", "Creates posts and sends them for approval, in their brands only."),
    client: t("agency.users.roleHint.client", "Same as staff, for the client's own brands."),
  };

  return (
    <Modal title={row ? t("agency.users.editTitle", "Edit {{name}}", { name: row.user.name }) : t("agency.users.inviteTitle", "Invite a user")}
      sub={row ? undefined : t("agency.users.inviteSub", "They get an email with a link to set their password.")} onClose={onClose}>
      {!row && (
        <>
          <Field label={t("agency.users.form.name", "Name")}><input style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label={t("agency.users.form.email", "Email")}><input style={inputStyle} type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        </>
      )}
      <Group label={t("agency.users.form.role", "Role")}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {AGENCY_ROLES.map((r) => (
            <label key={r} style={{ display: "flex", gap: 10, alignItems: "flex-start", cursor: "pointer", padding: "10px 12px", borderRadius: 10, border: "1px solid " + (role === r ? "var(--ink-on-paper-1)" : "var(--line-1)") }}>
              <input type="radio" name="role" checked={role === r} onChange={() => setRole(r)} style={{ marginTop: 3 }} />
              <span>
                <span style={{ fontWeight: 700, fontSize: 13.5 }}>{roleLabel(r)}</span>
                <span style={{ display: "block", fontSize: 12.5, color: "var(--ink-on-paper-3)" }}>{roleHint[r]}</span>
              </span>
            </label>
          ))}
        </div>
      </Group>
      {role !== "agency_admin" && (
        <Group label={t("agency.users.form.brands", "Brands")} hint={t("agency.users.form.brandsHint", "{{count}} selected", { count: brandIds.length })}>
          {brands.length === 0
            ? <div style={{ fontSize: 13, color: "var(--ink-on-paper-3)" }}>{t("agency.users.form.noBrands", "Create brands on the Connections page first.")}</div>
            : <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {brands.map((b) => <Chip key={b.id} active={brandIds.includes(b.id)} onClick={() => toggleBrand(b.id)}>{b.name}</Chip>)}
              </div>}
        </Group>
      )}
      {error && <div role="alert" style={{ color: "var(--vm-red)", fontSize: 13, fontWeight: 600, marginBottom: 12 }}>{error}</div>}
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        <Btn kind="ghost" onClick={onClose}>{t("agency.users.cancel", "Cancel")}</Btn>
        <Btn onClick={saving ? undefined : () => void save()}>
          {saving ? t("agency.users.saving", "Saving…") : row ? t("agency.users.save", "Save") : t("agency.users.sendInvite", "Send invite")}
        </Btn>
      </div>
    </Modal>
  );
}
