import { getEditorParagraphPlainText } from "@/lib/editorjs/getEditorParagraphPlainText";
import { getJournalCritIssuePath } from "@/lib/routes/journalCrit";
import { buildPageMetadata } from "@/lib/seo/buildPageMetadata";
import { resolveIssueShareImage } from "@/lib/seo/resolveShareImage";
import { truncatePlainText } from "@/lib/text/truncatePlainText";

export function buildJournalCritIssueMetadata(issue) {
  if (!issue) {
    return { title: "Journal Crit" };
  }

  const titleParts = [];

  if (issue.issueNumber) {
    titleParts.push(`Issue ${issue.issueNumber}`);
  }

  if (issue.title) {
    titleParts.push(issue.title);
  }

  return buildPageMetadata({
    title: titleParts.length ? titleParts.join(" — ") : "Journal Crit",
    description: truncatePlainText(getEditorParagraphPlainText(issue.contents)),
    path: issue.issueNumber ? getJournalCritIssuePath(issue.issueNumber) : "/journal-crit",
    image: resolveIssueShareImage(issue),
  });
}
