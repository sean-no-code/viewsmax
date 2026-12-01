// Agency review workflow in the composer: who a post is assigned to, the
// internal comment thread, and — for agency admins — approve / request
// changes. Approving only marks the post approved; someone still schedules it
// or posts it now with the composer's own buttons.
import { useEffect, useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { isAgencyAdmin } from "@/lib/access";
import { agencyApi, type Assignee } from "@/lib/agency-api";
import { viewsMaxApi, type Post, type PostReviewComment } from "@/lib/api-service";
import { Btn, Chip, Icon } from "@/components/analytics/primitives";
import { statusChip } from "@/components/post/PostList";

const selectStyle: CSSProperties = {
  width: "100%", fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--ink-on-paper-1)", background: "var(--paper-0)",
  border: "1px solid var(--line-2)", borderRadius: 10, padding: "8px 10px",
};

let assigneesCache: Promise<Assignee[]> | null = null;
/** People a post can be assigned to (owner + joined members), fetched once per page load. */
function useAssignees(): Assignee[] {
  const [list, setList] = useState<Assignee[]>([]);
  useEffect(() => {
    assigneesCache ??= agencyApi.assignees().then((r) => r.data ?? []);
    let live = true;
    void assigneesCache.then((l) => { if (live) setList(l); });
    return () => { live = false; };
  }, []);
  return list;
}

/** Choose who reviews / acts on a post next. */
export function ReviewerSelect({ value, onChange }: { value: number | null; onChange: (id: number | null) => void }) {
  const { t } = useTranslation();
  const assignees = useAssignees();
  return (
    <select aria-label={t("post.review.assignee", "Assign to")} value={value ?? ""} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)} style={selectStyle}>
      <option value="">{t("post.review.nobody", "Not assigned")}</option>
      {assignees.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
    </select>
  );
}

export default function ReviewPanel({ post, onChange }: { post: Post; onChange: (post: Post) => void }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const admin = isAgencyAdmin(user);
  const [comments, setComments] = useState<PostReviewComment[]>([]);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    void agencyApi.reviewComments(post.id).then((r) => { if (live && r.data) setComments(r.data); });
    return () => { live = false; };
  }, [post.id, post.status]);

  const addComment = async () => {
    if (!body.trim()) return;
    setBusy(true);
    const res = await agencyApi.addReviewComment(post.id, body.trim());
    setBusy(false);
    if (res.success && res.data) { setComments((c) => [...c, res.data!]); setBody(""); }
    else toast.error(res.error ?? t("post.review.commentFailed", "Couldn't add the comment."));
  };

  const remove = async (id: number) => {
    const res = await agencyApi.deleteReviewComment(post.id, id);
    if (res.success) setComments((c) => c.filter((x) => x.id !== id));
    else toast.error(res.error);
  };

  const decide = async (decision: "approved" | "changes_requested") => {
    setBusy(true);
    const res = await agencyApi.reviewPost(post.id, decision, body.trim() || undefined);
    setBusy(false);
    if (!res.success || !res.data) { toast.error(res.error ?? t("post.review.decisionFailed", "Couldn't save the decision.")); return; }
    setBody("");
    onChange(res.data);
    toast.success(decision === "approved"
      ? t("post.review.approvedToast", "Approved. Schedule it or post it now when ready.")
      : t("post.review.changesToast", "Changes requested."));
  };

  // A plain update: reassigning is not a decision.
  const reassign = async (id: number | null) => {
    const res = await viewsMaxApi.updatePost(post.id, { assigned_to_user_id: id });
    if (res.success && res.data) { onChange(res.data); toast.success(t("post.review.reassigned", "Assignment updated.")); }
    else toast.error(res.error ?? t("post.review.reassignFailed", "Couldn't change the assignment."));
  };

  // The brand's no-login link, for sending this post to the client.
  const copyClientLink = async () => {
    if (!post.brand_id) return;
    const res = await agencyApi.reviewLink(post.brand_id);
    if (!res.data) { toast.error(t("post.review.noClientLink", "This brand has no client review link yet. Create one on the Connections page.")); return; }
    try { await navigator.clipboard.writeText(res.data.url); toast.success(t("post.review.clientLinkCopied", "Client review link copied.")); }
    catch { toast.message(res.data.url); }
  };

  const chip = statusChip(post.status, t);
  const reviewable = post.status === "draft" || post.status === "review" || post.status === "approved";
  const me = Number(user?.id);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span className="vm-eyebrow" style={{ color: "var(--ink-on-paper-3)" }}>{t("post.review.title", "Review")}</span>
        <Chip tone={chip.tone}>{chip.label}</Chip>
      </div>

      {admin && reviewable && (
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 5 }}>{t("post.review.assignee", "Assign to")}</div>
          <ReviewerSelect value={post.assigned_to_user_id ?? null} onChange={(id) => void reassign(id)} />
        </div>
      )}
      {!admin && post.assignee && (
        <div style={{ fontSize: 12.5, color: "var(--ink-on-paper-3)" }}>{t("post.review.assignedTo", "Assigned to {{name}}", { name: post.assignee.name })}</div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 320, overflowY: "auto" }}>
        {comments.length === 0 && <div style={{ fontSize: 12.5, color: "var(--ink-on-paper-3)" }}>{t("post.review.empty", "No comments yet.")}</div>}
        {comments.map((c) => (
          <div key={c.id} style={{ background: c.kind === "comment" ? "var(--paper-1)" : c.kind === "approved" ? "rgba(15,182,126,.10)" : "rgba(255,176,32,.12)", borderRadius: 10, padding: "8px 10px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 12, color: "var(--ink-on-paper-3)" }}>
              <span>
                <strong style={{ color: "var(--ink-on-paper-1)" }}>{c.author.name}</strong>
                {c.author.external && ` · ${t("post.review.client", "client")}`}
                {c.kind === "approved" && ` · ${t("post.review.approved", "approved")}`}
                {c.kind === "changes_requested" && ` · ${t("post.review.changesRequested", "asked for changes")}`}
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                {new Date(c.created_at).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                {(admin || c.author.id === me) && c.kind === "comment" && (
                  <button onClick={() => void remove(c.id)} title={t("post.review.delete", "Delete")} style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}>
                    <Icon name="trash-2" size={12} stroke="var(--ink-on-paper-3)" />
                  </button>
                )}
              </span>
            </div>
            {c.body && <div style={{ fontSize: 13.5, marginTop: 3, whiteSpace: "pre-wrap" }}>{c.body}</div>}
          </div>
        ))}
      </div>

      <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3} placeholder={t("post.review.placeholder", "Add a comment…")}
        style={{ ...selectStyle, resize: "vertical", fontSize: 13.5 }} />
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Btn kind="ghost" size="sm" onClick={busy ? undefined : () => void addComment()}>{t("post.review.comment", "Comment")}</Btn>
        {admin && post.brand_id && (post.status === "review" || post.status === "approved") && (
          <Btn kind="ghost" size="sm" icon="link" onClick={() => void copyClientLink()}>{t("post.review.copyClientLink", "Copy client review link")}</Btn>
        )}
        {admin && (post.status === "review" || post.status === "draft") && (
          <>
            <Btn kind="ghost" size="sm" onClick={busy ? undefined : () => void decide("changes_requested")}>{t("post.review.requestChanges", "Request changes")}</Btn>
            <Btn size="sm" icon="check" onClick={busy ? undefined : () => void decide("approved")}>{t("post.review.approve", "Approve")}</Btn>
          </>
        )}
      </div>
    </div>
  );
}
