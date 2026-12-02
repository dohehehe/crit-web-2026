"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { EditorContent } from "@/components/editor/EditorContent";
import { normalizeBlocks } from "@/lib/editorjs/normalizeBlocks";
import { PostVideoEmbed } from "@/components/posts/PostVideoEmbed";
import { getSectionMode } from "@/lib/admin/section-mode";
import { getJournalCritIssuePath } from "@/lib/routes/journalCrit";
import {
  formatAuthorNames,
  getAuthorDisplayName,
  getPostAuthors,
  getPostContributors,
} from "@/lib/posts/formatAuthorNames";
import { getAuthorPath } from "@/lib/routes/authors";
import { IssuePdfLink } from "@/components/issues/IssuePdfLink";
import { formatPostDate } from "@/lib/posts/formatPostDate";
import { getPostPath } from "@/lib/routes/posts";
import styles from "./PostView.module.css";

function PostAuthorNames({ post, locale, className }) {
  const authors = getPostAuthors(post);
  if (authors.length === 0) {
    return null;
  }

  return (
    <p className={className}>
      {authors.map((author, index) => {
        const label = getAuthorDisplayName(author, locale);

        return (
          <span key={author.id ?? `${author.name}-${index}`}>
            {index > 0 ? ", " : null}
            {author.id ? (
              <Link href={getAuthorPath(author)} className={styles.authorLink}>
                {label}
              </Link>
            ) : (
              label
            )}
          </span>
        );
      })}
    </p>
  );
}

function AuthorAside({ authors, locale }) {
  const cards = authors.filter((author) => author.imgUrl || author.description);

  return (
    <div className={styles.authorContainer}>
      <ul className={styles.authorNameList}>
        {authors.map((author, index) => (
          <li
            key={author.id ?? `${author.name}-${index}`}
            className={styles.authorNameItem}
          >
            {author.id ? (
              <Link href={getAuthorPath(author)}>
                {getAuthorDisplayName(author, locale)}
              </Link>
            ) : (
              getAuthorDisplayName(author, locale)
            )}
          </li>
        ))}
      </ul>
      {cards.length > 0 ? (
        <ul className={styles.authorCardList}>
          {cards.map((author, index) => {
            const card = (
              <>
                {author.imgUrl ? (
                  <Image
                    src={author.imgUrl}
                    alt=""
                    width={100}
                    height={100}
                    className={styles.authorCardImage}
                  />
                ) : null}
                {author.description ? (
                  <p className={`${styles.authorCardDescription}`}>
                    {author.description}
                  </p>
                ) : null}
              </>
            );

            return (
              <li
                key={author.id ?? `${author.name}-${index}`}
                className={styles.authorCardItem}
              >
                {author.id ? (
                  <Link
                    href={getAuthorPath(author)}
                    className={styles.authorCardLink}
                  >
                    {card}
                  </Link>
                ) : (
                  <div className={styles.authorCardLink}>{card}</div>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function PostAsideBanner({ banner }) {
  if (!banner?.imgUrl) {
    return null;
  }

  const content = (
    <div className={styles.banner}>
      <Image
        src={banner.imgUrl}
        alt=""
        fill
        className={styles.bannerImage}
      />
    </div>
  );

  if (banner.linkUrl) {
    return (
      <a
        href={banner.linkUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.bannerLink}
      >
        {content}
      </a>
    );
  }

  return content;
}

export function PostView({ post, issue, issuePosts = [], banner = null }) {
  const [locale, setLocale] = useState("ko");

  if (!post) {
    return (
      <p className={`${styles.empty} caption gray-65`}>
        표시할 게시물이 없습니다.
      </p>
    );
  }

  const isJournal = post.section && getSectionMode(post.section) === "journal";
  const isChannel = post.section && getSectionMode(post.section) === "channel";
  const showVideo = isChannel && post.videoUrl;
  const category = post.category?.name
    ? { id: post.category.id, name: post.category.name }
    : null;
  const keywords = post.keywords ?? [];
  const hasTags = category || keywords.length > 0;
  const otherIssuePosts = issuePosts.filter(
    (issuePost) => issuePost.id !== post.id
  );
  const hasEnglishContent = normalizeBlocks(post.contentEn).length > 0;
  const activeLocale = hasEnglishContent && locale === "en" ? "en" : "ko";
  const subtitle = activeLocale === "en" ? post.subtitleEn : post.subtitle;
  const title =
    activeLocale === "en" && post.slug?.trim() ? post.slug.trim() : post.title;
  const content = activeLocale === "en" ? post.contentEn : post.content;
  const thumbnailCaption =
    (activeLocale === "en"
      ? post.thumbnailCaptionEn
      : post.thumbnailCaptionKr
    )?.trim() ?? "";
  const authors = getPostAuthors(post);
  const contributors = getPostContributors(post);

  return (
    <>
      <article className={styles.article} data-locale={activeLocale}>
        {showVideo ? (
          <PostVideoEmbed videoUrl={post.videoUrl} title={title} />
        ) : post.thumbnailImg ? (
          <section className={styles.thumbnailSection}>
            <figure className={styles.thumbnail}>
              <Image
                src={post.thumbnailImg}
                alt={thumbnailCaption ? "" : (title ?? "")}
                width={0}
                height={0}
                className={styles.thumbnailImage}
                priority
              />
              {thumbnailCaption ? (
                <figcaption
                  className={`caption ${styles.thumbnailCaption}${hasEnglishContent
                    ? ` ${styles.thumbnailCaptionWithSwitch}`
                    : ""
                    }`}
                >
                  {thumbnailCaption}
                </figcaption>
              ) : null}
            </figure>
          </section>
        ) : null}

        <header className={styles.header}>
          {hasEnglishContent ? (
            <div className={styles.langueSwitch}>
              <button
                type="button"
                className={`${styles.langueSwitchButtonKo}${activeLocale === "ko"
                  ? ` ${styles.langueSwitchButtonActive}`
                  : ""
                  }`}
                aria-pressed={activeLocale === "ko"}
                onClick={() => setLocale("ko")}
              >
                한국어
              </button>
              <button
                type="button"
                className={`${styles.langueSwitchButtonEn}${activeLocale === "en"
                  ? ` ${styles.langueSwitchButtonActive}`
                  : ""
                  }`}
                aria-pressed={activeLocale === "en"}
                onClick={() => setLocale("en")}
              >
                English
              </button>
            </div>
          ) : null}
          {title ? (
            <h1 className={styles.title}>{title}</h1>
          ) : null}
          {subtitle ? (
            <h2 className={styles.subtitle}>{subtitle}</h2>
          ) : null}
          <div className={styles.infoContainer}>
            <PostAuthorNames
              post={post}
              locale={activeLocale}
              className={styles.author}
            />
            {post.date ? (
              <p className={styles.date}>
                {formatPostDate(post.date)}
              </p>
            ) : null}
          </div>
        </header>

        {content ? (
          <section className={styles.contents}>
            <EditorContent contents={content} locale={activeLocale} />
          </section>
        ) : null}
      </article>
      <aside className={styles.aside}>
        {isJournal && issue?.fileUrl ? (
          <div className={`${styles.asideItem} menu-en`}>
            <IssuePdfLink
              fileUrl={issue.fileUrl}
              className={`${styles.asideButton} menu-en`}
            >
              PDF Download
            </IssuePdfLink>
          </div>
        ) : null}

        {authors.length > 0 ? (
          <div className={styles.asideItem}>
            <div className={`${styles.asideTitle} menu-en`}>
              {authors.length > 1 ? "Authors" : "Author"}
            </div>
            <AuthorAside authors={authors} locale={activeLocale} />
          </div>
        ) : null}

        {contributors.length > 0 ? (
          <div className={styles.asideItem}>
            <div className={`${styles.asideTitle} menu-en`}>
              {contributors.length > 1 ? "Contributors" : "Contributor"}
            </div>
            <AuthorAside authors={contributors} locale={activeLocale} />
          </div>
        ) : null}

        {hasTags ? (
          <div className={`${styles.asideItem} menu-en`}>
            <div className={`${styles.asideTitle} menu-en`}>Tag</div>
            <ul className={styles.tagList}>
              {category ? (
                <li
                  className={`${styles.tagItem} ${styles.tagCategory}`}
                  key={`category-${category.id}`}
                >
                  <Link href={`/search?tag=category-${category.id}`}>
                    {category.name}
                  </Link>
                </li>
              ) : null}
              {keywords.map((keyword) => (
                <li className={styles.tagItem} key={keyword.id}>
                  <Link href={`/search?tag=${keyword.id}`}>{keyword.name}</Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {isJournal && issue ? (
          <div className={`${styles.asideItem} ${styles.asideItemIssue}`}>
            <div className={`${styles.asideTitle} menu-en ${styles.asideIssueTitle}`}>
              {issue.issueNumber ? (
                <Link href={getJournalCritIssuePath(issue.issueNumber)}>
                  Issue {issue.issueNumber} <br /> From This Issue
                </Link>
              ) : null}
            </div>
            {otherIssuePosts.length ? (
              <ol className={styles.issuePostList}>
                {otherIssuePosts.map((issuePost) => (
                  <li key={issuePost.id}>
                    <Link
                      href={getPostPath(issuePost, {
                        issueNumber: issue.issueNumber,
                      })}
                      className={`${styles.issuePostItem}`}
                    >
                      <span className={`${styles.issuePostTitle} thumb-title`}>
                        {issuePost.title}
                      </span>
                      {formatAuthorNames(issuePost) ? (
                        <span className={`${styles.issuePostAuthor} p`}>
                          {formatAuthorNames(issuePost)}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ol>
            ) : null}
          </div>
        ) : null}

        <PostAsideBanner banner={banner} />
      </aside>
    </>
  );
}
