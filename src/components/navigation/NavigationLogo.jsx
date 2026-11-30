"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CHANNEL_PATH_PREFIX, isChannelPath } from "@/lib/routes/channel";
import {
  JOURNAL_CRIT_PATH_PREFIX,
  isJournalCritOrangeBackgroundPath,
} from "@/lib/routes/journalCrit";
import { isPostDetailPath } from "@/lib/routes/posts";
import styles from "@/components/navigation/Navigation.module.css";

export function NavigationLogo() {
  const pathname = usePathname();
  const isJournalCrit = isJournalCritOrangeBackgroundPath(pathname);
  const isChannel = isChannelPath(pathname);
  const hideLogo = isPostDetailPath(pathname);

  return (
    <Link
      href={isJournalCrit ? JOURNAL_CRIT_PATH_PREFIX : isChannel ? CHANNEL_PATH_PREFIX : "/"}
      className={`${styles.logoLink}${isJournalCrit ? ` ${styles.logoLinkJournal}` : ""}${hideLogo ? ` ${styles.logoLinkDetailHidden}` : ""}`}
      aria-label={isJournalCrit ? "Journal Crit" : isChannel ? "Channel" : "CRIT 홈"}
    >
      <span className={styles.logoStack}>
        <Image
          src={isChannel ? "/logo-white.svg" : "/logo-black.svg"}
          alt=""
          width={400}
          height={129}
          className={`${styles.logo} ${styles.logoDefault} ${isJournalCrit ? styles.logoHidden : styles.logoVisible}`}
          priority
        />
        <Image
          src="/journal-crit-logo.svg"
          alt=""
          width={746}
          height={370}
          className={`${styles.logoJournal} ${isJournalCrit ? styles.logoVisible : styles.logoHidden}`}
          priority
        />
      </span>
    </Link>
  );
}
