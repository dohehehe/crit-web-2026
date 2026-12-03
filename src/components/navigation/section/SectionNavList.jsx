"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useNavigationMenu } from "@/components/navigation/NavigationMenuContext";
import { useScrolled } from "@/hooks/useScrolled";
import { isJournalCritIssuePath } from "@/lib/routes/journalCrit";
import { isPostDetailPath } from "@/lib/routes/posts";
import { getSectionHref, isSectionHrefActive } from "@/lib/sections/getSectionHref";
import styles from "@/components/navigation/section/SectionNav.module.css";

const HOME_HREF = "/";
const HEADER_SCROLL_THRESHOLD = 140;
const HOME_LABELS = { en: "Home", kr: "홈" };

function getSectionLabels(section) {
  return {
    en: section.slug ?? section.name ?? "",
    kr: section.name ?? section.slug ?? "",
  };
}

export function SectionNavList({ sections }) {
  const pathname = usePathname();
  const { isOpen } = useNavigationMenu();
  const isScrolled = useScrolled(HEADER_SCROLL_THRESHOLD);
  const isHomeActive = pathname === HOME_HREF;
  const isDetail = isPostDetailPath(pathname);
  const isJournalIssue = isJournalCritIssuePath(pathname);
  const showHomeFromStart = isDetail || isJournalIssue;
  const showHome = isScrolled || isOpen || showHomeFromStart;
  const homeDetailOnly = showHomeFromStart && !isScrolled && !isOpen;

  return (
    <div
      className={`${styles.sectionList}${isOpen ? ` ${styles.menuOpen}` : ""}`}
      aria-label="Sections"
    >
      <ul className={styles.list}>
        {showHome ? (
          <li className={`${styles.item}${homeDetailOnly ? ` ${styles.homeDetailOnly}` : ""}`}>
            <Link
              href={HOME_HREF}
              className={styles.sectionLink}
              aria-label={isHomeActive ? HOME_LABELS.kr : HOME_LABELS.en}
              aria-current={isHomeActive ? "page" : undefined}
            >
              <span className={styles.labelStack} aria-hidden>
                <span className={`${styles.labelEn} menu-en`}>{HOME_LABELS.en}</span>
                <span className={`${styles.labelKr} menu-kr`}>{HOME_LABELS.kr}</span>
              </span>
            </Link>
          </li>
        ) : null}
        {sections.map((section) => {
          const href = getSectionHref(section);
          const isActive = isSectionHrefActive(pathname, href);
          const { en, kr } = getSectionLabels(section);

          return (
            <li key={section.id} className={styles.item}>
              <Link
                href={href}
                className={styles.sectionLink}
                aria-label={isActive ? kr : en}
                aria-current={isActive ? "page" : undefined}
              >
                <span className={styles.labelStack} aria-hidden>
                  <span className={`${styles.labelEn} menu-en`}>{en}</span>
                  <span className={`${styles.labelKr} menu-kr`}>{kr}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
