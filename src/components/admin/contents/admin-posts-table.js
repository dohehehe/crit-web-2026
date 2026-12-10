"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { sortPostsByDateDesc } from "@/lib/admin/sortPostsByDate";
import styles from "@/components/admin/shared/admin-posts-table.module.css";

function formatActiveStatus(isActive) {
  return isActive ? "공개" : "비공개";
}

function boolMapFromPosts(posts, field) {
  return Object.fromEntries(posts.map((post) => [post.id, Boolean(post[field])]));
}

function namesFrom(rows) {
  return (rows ?? []).map((row) => row.authors?.name).filter(Boolean);
}

function formatPostAuthors(post) {
  const authors = namesFrom(post.post_author);
  const contributors = namesFrom(post.post_contributor);
  const parts = [];

  if (authors.length > 0) {
    parts.push(authors.join(", "));
  }

  if (contributors.length > 0) {
    parts.push(`기여자 ${contributors.join(", ")}`);
  }

  return parts.length > 0 ? parts.join(" · ") : "—";
}

function formatPostDate(date) {
  if (!date) {
    return "—";
  }

  return date;
}

export function AdminPostsTable({ posts }) {
  const { mutate } = useApiMutation("PATCH");
  const [activeById, setActiveById] = useState({});
  const [primaryById, setPrimaryById] = useState({});
  const [pendingKeys, setPendingKeys] = useState(() => new Set());
  const sortedPosts = useMemo(() => sortPostsByDateDesc(posts), [posts]);

  useEffect(() => {
    setActiveById(boolMapFromPosts(sortedPosts, "is_active"));
    setPrimaryById(boolMapFromPosts(sortedPosts, "is_primary"));
  }, [sortedPosts]);

  async function handleToggle(postId, field) {
    const isPrimaryField = field === "is_primary";
    const valuesById = isPrimaryField ? primaryById : activeById;
    const setValuesById = isPrimaryField ? setPrimaryById : setActiveById;
    const current = valuesById[postId] ?? false;
    const next = !current;
    const pendingKey = `${postId}:${field}`;

    setValuesById((prev) => ({ ...prev, [postId]: next }));
    setPendingKeys((prev) => new Set(prev).add(pendingKey));

    try {
      await mutate(`posts/${postId}`, { [field]: next });
    } catch {
      setValuesById((prev) => ({ ...prev, [postId]: current }));
    } finally {
      setPendingKeys((prev) => {
        const nextPending = new Set(prev);
        nextPending.delete(pendingKey);
        return nextPending;
      });
    }
  }

  if (sortedPosts.length === 0) {
    return <p className={`${styles.empty} caption gray-65`}>표시할 게시물이 없습니다.</p>;
  }

  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col" className="caption">
              날짜
            </th>
            <th scope="col" className="caption">
              제목
            </th>
            <th scope="col" className="caption">
              작성자
            </th>
            <th scope="col" className="caption">
              대표
            </th>
            <th scope="col" className="caption">
              공개
            </th>
          </tr>
        </thead>
        <tbody>
          {sortedPosts.map((post) => {
            const isActive = activeById[post.id] ?? Boolean(post.is_active);
            const isPrimary = primaryById[post.id] ?? Boolean(post.is_primary);
            const isActivePending = pendingKeys.has(`${post.id}:is_active`);
            const isPrimaryPending = pendingKeys.has(`${post.id}:is_primary`);

            return (
              <tr key={post.id}>
                <td className={`p ${styles.dateCell}`}>{formatPostDate(post.date)}</td>
                <td className="p">
                  <Link href={`/admin/contents/posts/${post.id}`} className={styles.titleLink}>
                    {post.title ?? "—"}
                  </Link>
                </td>
                <td className="p">{formatPostAuthors(post)}</td>
                <td className="p">
                  <input
                    type="checkbox"
                    className={styles.primaryCheck}
                    checked={isPrimary}
                    disabled={isPrimaryPending}
                    aria-label={`${post.title ?? "게시물"} 홈 상단 표시`}
                    onChange={() => handleToggle(post.id, "is_primary")}
                  />
                </td>
                <td className="p">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isActive}
                    aria-label={`${post.title ?? "게시물"} ${formatActiveStatus(isActive)}`}
                    className={`${styles.toggle} ${isActive ? styles.toggleOn : styles.toggleOff}`}
                    disabled={isActivePending}
                    onClick={() => handleToggle(post.id, "is_active")}
                  >
                    <span className={styles.toggleTrack}>
                      <span className={styles.toggleThumb} />
                    </span>
                    <span className={`${styles.toggleLabel} caption`}>
                      {formatActiveStatus(isActive)}
                    </span>
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
