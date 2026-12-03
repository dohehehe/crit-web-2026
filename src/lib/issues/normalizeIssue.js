import { parseCoverImage } from "@/lib/issues/coverImage";

export function normalizeIssueSummary(issue) {
  if (!issue) {
    return null;
  }

  return {
    id: issue.id,
    title: issue.title ?? "",
    issueNumber: issue.issue_number ?? "",
  };
}

export function normalizeIssue(issue) {
  if (!issue) {
    return null;
  }

  const cover = parseCoverImage(issue.cover_img);

  return {
    id: issue.id,
    title: issue.title ?? "",
    slug: issue.slug ?? "",
    issueNumber: issue.issue_number ?? "",
    coverImg: cover.url,
    coverCaptionKr: cover.captionKr,
    coverAuthorId: cover.authorId,
    contents: issue.description ?? null,
    fileUrl: issue.file_url ?? "",
  };
}
