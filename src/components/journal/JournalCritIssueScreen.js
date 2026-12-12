import { JournalCritView } from "@/components/journal/JournalCritView";
import { getOtherIssues } from "@/lib/issues/getIssues";
import { getPostsBySection } from "@/lib/posts/getPosts";
import { getSectionByPathSlug } from "@/lib/sections/getSections";
import styles from "./JournalCritView.module.css";

export async function JournalCritIssueScreen({ issue }) {
  const [section, otherIssues] = await Promise.all([
    getSectionByPathSlug("journal-crit"),
    getOtherIssues(issue.issueNumber, issue.id),
  ]);
  const posts = section
    ? await getPostsBySection(section.id, {
        issueId: issue.id,
        orderBy: "sort_order",
      })
    : [];

  return (
    <main className={`${styles.main} ${styles.mainOrange}`} data-journal-issue>
      <JournalCritView issue={issue} posts={posts} otherIssues={otherIssues} />
    </main>
  );
}
