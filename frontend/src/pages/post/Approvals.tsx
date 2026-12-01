// Post — Approvals: posts in the agency review workflow (in review, or
// approved and waiting to be scheduled). "Assigned to me" narrows to the posts
// waiting on the signed-in person; the choice lives in the URL.
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { PostListView } from "@/components/post/PostList";
import { Segmented } from "@/components/analytics/primitives";

export default function Approvals() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const mine = params.get("assigned") === "me";

  return (
    <PostListView
      key={mine ? "mine" : "all"}
      status="review,approved"
      assignedToMe={mine}
      eyebrow={t("post.approvals.eyebrow", "POST")}
      title={t("post.approvals.title", "Approvals.")}
      emptyLabel={mine
        ? t("post.approvals.emptyMine", "Nothing is waiting on you.")
        : t("post.approvals.empty", "No posts are waiting for approval. Send one for review from New Post.")}
      filters={
        <Segmented
          mono={false}
          options={[
            { id: "all", label: t("post.approvals.all", "All") },
            { id: "me", label: t("post.approvals.mine", "Assigned to me") },
          ]}
          value={mine ? "me" : "all"}
          onChange={(v) => setParams(v === "me" ? { assigned: "me" } : {}, { replace: true })}
        />
      }
    />
  );
}
