import { notFound } from "next/navigation";
import { JournalCritIssueScreen } from "@/components/journal/JournalCritIssueScreen";
import { getIssueByNumber } from "@/lib/issues/getIssues";
import { buildJournalCritIssueMetadata } from "@/lib/seo/buildJournalCritIssueMetadata";

export const revalidate = 60;

export async function generateMetadata({ params }) {
  const { issueNumber } = await params;
  const issue = await getIssueByNumber(issueNumber);

  if (!issue) {
    return {};
  }

  return buildJournalCritIssueMetadata(issue);
}

export default async function JournalCritIssuePage({ params }) {
  const { issueNumber } = await params;
  const issue = await getIssueByNumber(issueNumber);

  if (!issue) {
    notFound();
  }

  return <JournalCritIssueScreen issue={issue} />;
}
