"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useNavigationMenu } from "@/components/navigation/NavigationMenuContext";
import { isChannelPath } from "@/lib/routes/channel";
import { isJournalCritPath } from "@/lib/routes/journalCrit";
import styles from "@/components/navigation/search/SearchNav.module.css";
import Image from "next/image";

export function SearchNav() {
  const pathname = usePathname();
  const { isOpen, isSearchOpen, openSearch, closeSearch } = useNavigationMenu();
  const inputRef = useRef(null);
  const isVisibleOnMobile = isOpen || isSearchOpen;
  const toneClassName = isJournalCritPath(pathname)
    ? styles.searchFormJournal
    : isChannelPath(pathname)
      ? styles.searchFormChannel
      : "";

  useEffect(() => {
    if (isSearchOpen) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [isSearchOpen]);

  function handleSearchButtonClick(event) {
    if (isSearchOpen) {
      return;
    }

    event.preventDefault();
    openSearch();
  }

  return (
    <form
      action="/search"
      method="get"
      className={`${styles.searchForm}${toneClassName ? ` ${toneClassName}` : ""}${isSearchOpen ? ` ${styles.open}` : ""}${isVisibleOnMobile ? ` ${styles.visibleOnMobile}` : ""}`}
      onSubmit={closeSearch}
    >
      <input
        ref={inputRef}
        type="search"
        name="q"
        placeholder="검색어를 입력하세요."
        className={styles.searchInput}
        tabIndex={isSearchOpen ? 0 : -1}
        aria-hidden={!isSearchOpen}
        autoComplete="off"
      />
      <button
        type="submit"
        className={styles.searchButton}
        aria-label={isSearchOpen ? "검색" : "검색 열기"}
        aria-expanded={isSearchOpen}
        aria-controls="search-nav-content"
        onClick={handleSearchButtonClick}
      >
        <Image src="/search.svg" alt="" width={26.05} height={26.05} aria-hidden />
      </button>
    </form>
  );
}
