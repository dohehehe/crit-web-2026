import { JournalCritIssueScreen } from "@/components/journal/JournalCritIssueScreen";
import { PreparingMessage } from "@/components/status/StatusMessage";
import { getLatestIssue } from "@/lib/issues/getIssues";
import { buildJournalCritIssueMetadata } from "@/lib/seo/buildJournalCritIssueMetadata";

export const revalidate = 60;

export async function generateMetadata() {
  const issue = await getLatestIssue();

  if (!issue?.issueNumber) {
    return { title: "Journal Crit" };
  }

  return buildJournalCritIssueMetadata(issue);
}

export default async function JournalCritIndexPage() {
  const issue = await getLatestIssue();

  if (!issue?.issueNumber) {
    return <PreparingMessage />;
  }

  return <JournalCritIssueScreen issue={issue} />;
}
