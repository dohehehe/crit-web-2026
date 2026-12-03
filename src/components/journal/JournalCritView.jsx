import Image from "next/image";
import Link from "next/link";
import { EditorContent } from "@/components/editor/EditorContent";
import { PreparingMessage } from "@/components/status/StatusMessage";
import { formatAuthorNames } from "@/lib/posts/formatAuthorNames";
import { getAuthorPath } from "@/lib/routes/authors";
import { getJournalCritIssuePath } from "@/lib/routes/journalCrit";
import { IssuePdfLink } from "@/components/issues/IssuePdfLink";
import { getPostPath } from "@/lib/routes/posts";
import { sortPostsBySortOrder } from "@/lib/admin/sortPostsBySortOrder";
import styles from "./JournalCritView.module.css";

export function JournalCritView({ issue, posts, otherIssues = [] }) {
  if (!issue) {
    return <PreparingMessage />;
  }

  const orderedPosts = posts?.length ? sortPostsBySortOrder(posts) : [];
  const coverCaption = issue.coverCaptionKr?.trim() ?? "";
  const coverAuthorId = issue.coverAuthorId?.trim() ?? "";

  return (
    <>
      <article className={styles.article}>
        <header className={styles.header}>
          {issue.issueNumber ? (
            <span className={styles.issueNumber}>
              Issue {issue.issueNumber}
            </span>
          ) : null}
          {issue.title ? (
            <h1 className={styles.title}>{issue.title}</h1>
          ) : null}
        </header>

        <section className={styles.media}>
          {issue.coverImg ? (
            <figure className={styles.cover}>
              <Image
                src={issue.coverImg}
                alt={coverCaption ? "" : (issue.title ?? "")}
                width={0}
                height={0}
                className={styles.coverImage}
                style={{ width: "100%", height: "auto" }}
                priority
              />
              {coverCaption ? (
                <figcaption className={`caption ${styles.coverCaption}`}>
                  {coverAuthorId ? (
                    <Link
                      href={getAuthorPath(coverAuthorId)}
                      className={styles.coverCaptionLink}
                    >
                      {coverCaption}
                    </Link>
                  ) : (
                    coverCaption
                  )}
                </figcaption>
              ) : null}
            </figure>
          ) : null}
          {issue.fileUrl ? (
            <div className={styles.download}>
              <IssuePdfLink fileUrl={issue.fileUrl} className="tag-keyword">
                PDF 다운로드
              </IssuePdfLink>
            </div>
          ) : null}
        </section>

        {issue.contents ? (
          <section className={styles.contents}>
            <EditorContent contents={issue.contents} />
          </section>
        ) : null}

        {orderedPosts.length ? (
          <section className={styles.posts} aria-label="이슈 게시물">
            <h3 className={styles.postsTitle}>Contents</h3>
            <ol className={styles.postList}>
              {orderedPosts.map((post) => (
                <li key={post.id} className={styles.postItem}>
                  <Link
                    href={getPostPath(post, { issueNumber: issue.issueNumber })}
                    className={`${styles.postLink}`}
                  >
                    <span className={styles.postTitle}>
                      {post.title}
                    </span>
                    {formatAuthorNames(post) ? (
                      <span className={styles.author}>
                        {formatAuthorNames(post)}
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        ) : null}
      </article>

      {otherIssues.length ? (
        <aside className={styles.aside} aria-label="다른 이슈">
          <h3 className={styles.asideHeading}>Other Issues</h3>
          <ol className={styles.asideList}>
            {otherIssues.map((otherIssue) => (
              <li key={otherIssue.id} className={styles.asideItem}>
                <Link
                  href={getJournalCritIssuePath(otherIssue.issueNumber)}
                  className={styles.asideLink}
                >
                  {otherIssue.issueNumber ? (
                    <span className={styles.asideIssueNumber}>
                      Issue {otherIssue.issueNumber}
                    </span>
                  ) : null}
                  {otherIssue.title ? (
                    <span className={styles.asideIssueTitle}>
                      {otherIssue.title}
                    </span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ol>
          <div className={styles.asideBlank}></div>
        </aside>
      ) : null}
    </>
  );
}
