// /review/:token — a client reviews an agency brand's posts without an
// account: comment, approve, or ask for changes. Approving only marks a post
// approved; the agency still schedules it. Private by design: noindex, no
// auth headers, the link (and an optional password) is the credential.
import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { API_BASE_URL, resolveMediaUrl, type PostReviewComment } from "@/lib/api-service";
import { Btn, Chip } from "@/components/analytics/primitives";
import { PMAP } from "@/components/post/composer";

interface ReviewPost {
  id: number;
  status: "review" | "approved";
  caption: string | null;
  media: { type: "image" | "video"; url: string }[];
  scheduled_at: string | null;
  targets: { platform: string; account: string | null; caption: string | null }[];
  comments: PostReviewComment[];
}

interface ReviewPage {
  agency: { name: string; logo_url: string | null; accent_color: string };
  brand: { name: string };
  posts?: ReviewPost[];
}

const NAME_KEY = "vm_review_name";
const passKey = (token: string) => `vm_review_pass:${token}`;

const readStored = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const writeStored = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* blocked storage */ } };

async function api<T>(path: string, init: { method?: string; body?: unknown; pass?: string | null } = {}): Promise<{ status: number; json: (T & { message?: string; code?: string; errors?: Record<string, string[]> }) | null }> {
  try {
    const res = await fetch(`${API_BASE_URL ?? ""}/api/review/${path}`, {
      method: init.method ?? "GET",
      headers: { Accept: "application/json", "Content-Type": "application/json", ...(init.pass ? { "X-Review-Pass": init.pass } : {}) },
      body: init.body ? JSON.stringify(init.body) : undefined,
    });
    return { status: res.status, json: await res.json().catch(() => null) };
  } catch {
    return { status: 0, json: null };
  }
}

const field: CSSProperties = {
  width: "100%", boxSizing: "border-box", fontFamily: "var(--font-body)", fontSize: 14, color: "var(--ink-on-paper-1)",
  background: "var(--paper-0)", border: "1px solid var(--line-2)", borderRadius: 10, padding: "10px 12px",
};

export default function BrandReview() {
  const { t } = useTranslation();
  const { token = "" } = useParams();
  const [page, setPage] = useState<ReviewPage | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "password" | "gone" | "missing" | "error">("loading");
  const [pass, setPass] = useState<string | null>(() => readStored(passKey(token)));
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [name, setName] = useState(() => readStored(NAME_KEY) ?? "");

  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => { meta.remove(); };
  }, []);

  const load = useCallback(async () => {
    const { status, json } = await api<{ data: ReviewPage }>(token, { pass });
    if (status === 200 && json) { setPage(json.data); setState("ready"); }
    else if (status === 401 && json) { setPage(json.data); setState("password"); }
    else if (status === 410) setState("gone");
    else if (status === 404) setState("missing");
    else setState("error");
  }, [token, pass]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (page?.agency?.name) document.title = t("review.pageTitle", "{{brand}} · posts to review", { brand: page.brand.name });
  }, [page, t]);

  const unlock = async () => {
    setPasswordError(null);
    const { status, json } = await api<{ data: { pass: string } }>(`${token}/unlock`, { method: "POST", body: { password } });
    if (status === 200 && json) { writeStored(passKey(token), json.data.pass); setPass(json.data.pass); }
    else setPasswordError(json?.message ?? t("review.passwordWrong", "That password isn't right."));
  };

  const rememberName = (v: string) => { setName(v); writeStored(NAME_KEY, v); };

  const replacePost = (post: ReviewPost) => setPage((p) => (p ? { ...p, posts: (p.posts ?? []).map((x) => (x.id === post.id ? post : x)) } : p));

  const accent = page?.agency.accent_color ?? "var(--vm-red)";

  if (state === "loading") return <Shell><p style={{ color: "var(--ink-on-paper-3)" }}>{t("review.loading", "Loading…")}</p></Shell>;
  if (state === "gone" || state === "missing" || state === "error") {
    return (
      <Shell>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 24 }}>
          {state === "gone" ? t("review.goneTitle", "This review link has been turned off") : state === "missing" ? t("review.missingTitle", "This review link doesn't exist") : t("review.errorTitle", "Something went wrong")}
        </h1>
        <p style={{ color: "var(--ink-on-paper-2)" }}>{state === "error" ? t("review.errorBody", "Try again in a moment.") : t("review.goneBody", "Ask the agency for a new link.")}</p>
      </Shell>
    );
  }

  return (
    <Shell>
      {page && <Header page={page} accent={accent} />}

      {state === "password" ? (
        <div style={{ maxWidth: 380 }}>
          <p style={{ color: "var(--ink-on-paper-2)" }}>{t("review.passwordPrompt", "Enter the password the agency gave you.")}</p>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void unlock(); }} style={field} aria-label={t("review.password", "Password")} />
          {passwordError && <p role="alert" style={{ color: "var(--vm-red)", fontSize: 13, fontWeight: 600 }}>{passwordError}</p>}
          <div style={{ marginTop: 12 }}><Btn onClick={() => void unlock()}>{t("review.open", "Open")}</Btn></div>
        </div>
      ) : (
        <>
          <div style={{ maxWidth: 380, marginBottom: 24 }}>
            <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, marginBottom: 6 }} htmlFor="reviewer-name">{t("review.yourName", "Your name")}</label>
            <input id="reviewer-name" value={name} onChange={(e) => rememberName(e.target.value)} placeholder={t("review.namePlaceholder", "Shown with your comments and approvals")} style={field} maxLength={80} />
          </div>
          {(page?.posts ?? []).length === 0 ? (
            <div style={{ background: "var(--paper-0)", border: "1px solid var(--line-1)", borderRadius: 18, padding: 40, textAlign: "center", color: "var(--ink-on-paper-3)" }}>
              {t("review.empty", "Nothing is waiting for your review right now.")}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              {page!.posts!.map((post) => <PostCard key={post.id} post={post} token={token} pass={pass} name={name} accent={accent} onChange={replacePost} />)}
            </div>
          )}
        </>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ minHeight: "100vh", background: "var(--paper-1)", padding: "32px 16px" }}>
      <div style={{ maxWidth: 760, margin: "0 auto", fontFamily: "var(--font-body)", color: "var(--ink-on-paper-1)" }}>{children}</div>
    </div>
  );
}

function Header({ page, accent }: { page: ReviewPage; accent: string }) {
  const { t } = useTranslation();
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, borderBottom: `3px solid ${accent}`, paddingBottom: 16, marginBottom: 24 }}>
      {page.agency.logo_url && <img src={page.agency.logo_url} alt="" style={{ maxHeight: 44, maxWidth: 160, objectFit: "contain" }} />}
      <div>
        <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 22 }}>{page.brand.name}</div>
        <div style={{ fontSize: 13, color: "var(--ink-on-paper-3)" }}>{t("review.subtitle", "Posts for review from {{agency}}", { agency: page.agency.name })}</div>
      </div>
    </div>
  );
}

function PostCard({ post, token, pass, name, accent, onChange }: { post: ReviewPost; token: string; pass: string | null; name: string; accent: string; onChange: (p: ReviewPost) => void }) {
  const { t } = useTranslation();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const needName = () => {
    if (name.trim()) return false;
    setError(t("review.nameNeeded", "Add your name above first."));
    return true;
  };

  const comment = async () => {
    if (needName() || !body.trim()) return;
    setBusy(true);
    const { status, json } = await api<{ data: PostReviewComment }>(`${token}/posts/${post.id}/comments`, { method: "POST", pass, body: { name, body } });
    setBusy(false);
    if (status === 201 && json) { onChange({ ...post, comments: [...post.comments, json.data] }); setBody(""); setError(null); }
    else setError(json?.message ?? t("review.failed", "Couldn't send that. Try again."));
  };

  const decide = async (decision: "approved" | "changes_requested") => {
    if (needName()) return;
    setBusy(true);
    const { status, json } = await api<{ data: ReviewPost }>(`${token}/posts/${post.id}/decision`, { method: "POST", pass, body: { name, decision, body: body.trim() || undefined } });
    setBusy(false);
    if (status === 200 && json) { onChange(json.data); setBody(""); setError(null); }
    else setError(json?.message ?? t("review.failed", "Couldn't send that. Try again."));
  };

  return (
    <div style={{ background: "var(--paper-0)", border: "1px solid var(--line-1)", borderRadius: 18, padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {post.targets.map((tg, i) => <Chip key={i}>{(PMAP[tg.platform]?.name ?? tg.platform) + (tg.account ? ` · ${tg.account}` : "")}</Chip>)}
        </div>
        <Chip tone={post.status === "approved" ? "up" : "amber"}>{post.status === "approved" ? t("review.approved", "Approved") : t("review.waiting", "Waiting for review")}</Chip>
      </div>
      {post.scheduled_at && (
        <div style={{ fontSize: 12.5, color: "var(--ink-on-paper-3)", marginBottom: 8 }}>
          {t("review.planned", "Planned for {{date}}", { date: new Date(post.scheduled_at).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) })}
        </div>
      )}
      {post.caption && <p style={{ whiteSpace: "pre-wrap", fontSize: 14.5, lineHeight: 1.55, margin: "0 0 12px" }}>{post.caption}</p>}
      {post.media.length > 0 && (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
          {post.media.map((m, i) => m.type === "video"
            ? <video key={i} src={resolveMediaUrl(m.url)} controls style={{ maxWidth: 320, maxHeight: 320, borderRadius: 12, background: "#000" }} />
            : <img key={i} src={resolveMediaUrl(m.url)} alt="" style={{ maxWidth: 220, maxHeight: 220, borderRadius: 12, objectFit: "cover" }} />)}
        </div>
      )}

      {post.comments.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8, margin: "8px 0 12px" }}>
          {post.comments.map((c) => (
            <div key={c.id} style={{ background: c.kind === "comment" ? "var(--paper-1)" : c.kind === "approved" ? "rgba(15,182,126,.10)" : "rgba(255,176,32,.12)", borderRadius: 10, padding: "8px 10px", fontSize: 13.5 }}>
              <strong>{c.author.name}</strong>
              <span style={{ color: "var(--ink-on-paper-3)" }}>
                {c.kind === "approved" ? ` · ${t("review.approvedIt", "approved")}` : c.kind === "changes_requested" ? ` · ${t("review.askedChanges", "asked for changes")}` : ""}
              </span>
              {c.body && <div style={{ whiteSpace: "pre-wrap", marginTop: 2 }}>{c.body}</div>}
            </div>
          ))}
        </div>
      )}

      <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3} placeholder={t("review.commentPlaceholder", "Comments or changes you'd like…")} style={{ ...field, resize: "vertical" }} />
      {error && <p role="alert" style={{ color: "var(--vm-red)", fontSize: 13, fontWeight: 600, margin: "8px 0 0" }}>{error}</p>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
        <Btn kind="ghost" size="sm" onClick={busy ? undefined : () => void comment()}>{t("review.comment", "Comment")}</Btn>
        <Btn kind="ghost" size="sm" onClick={busy ? undefined : () => void decide("changes_requested")}>{t("review.requestChanges", "Request changes")}</Btn>
        {post.status !== "approved" && (
          <span style={{ display: "inline-flex" }}>
            <button onClick={busy ? undefined : () => void decide("approved")} style={{ background: accent, color: "#fff", border: "none", borderRadius: 999, padding: "7px 15px", fontWeight: 700, fontSize: 12.5, cursor: "pointer", fontFamily: "var(--font-body)" }}>
              {t("review.approve", "Approve")}
            </button>
          </span>
        )}
      </div>
    </div>
  );
}
