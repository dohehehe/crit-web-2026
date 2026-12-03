"use client";

import { useLayoutEffect, useRef } from "react";
import { useNavigationMenu } from "@/components/navigation/NavigationMenuContext";
import styles from "@/components/navigation/Navigation.module.css";
import { InfoNav } from "@/components/navigation/info/InfoNav";
import { NavButton } from "@/components/navigation/NavButton";
import { NavCloseButton } from "@/components/navigation/NavCloseButton";
import { SearchNav } from "@/components/navigation/search/SearchNav";

export function NavigationContainer({
  children,
  instagramHref,
  youtubeHref,
  isLoggedIn = false,
}) {
  const { isOpen, isSearchOpen } = useNavigationMenu();
  const isNavOpen = isOpen || isSearchOpen;
  const navRef = useRef(null);

  useLayoutEffect(() => {
    if (!isNavOpen) {
      return undefined;
    }

    const media = window.matchMedia(
      `(max-width: ${getComputedStyle(document.documentElement).getPropertyValue("--breakpoint-mobile").trim() || "590px"})`,
    );
    const body = document.body;
    const html = document.documentElement;
    const nav = navRef.current;
    let lockedScrollY = 0;
    let lockedPath = "";
    let locked = false;

    const visibleHeight = (rect, viewportHeight) => {
      const start = Math.max(rect.top, 0);
      const end = Math.min(rect.bottom, viewportHeight);
      return Math.max(0, end - start);
    };

    let placing = false;

    const placeNav = () => {
      if (placing || !nav || !media.matches) {
        return;
      }

      placing = true;

      const viewportHeight = window.visualViewport?.height ?? window.innerHeight;

      nav.style.bottom = "auto";
      nav.style.top = "0px";
      nav.style.height = "100svh";
      const topAnchored = nav.getBoundingClientRect();

      nav.style.top = "auto";
      nav.style.bottom = "0px";
      const bottomAnchored = nav.getBoundingClientRect();
      const anchorToBottom = visibleHeight(bottomAnchored, viewportHeight) > visibleHeight(topAnchored, viewportHeight);
      const top = anchorToBottom ? Math.max(0, bottomAnchored.top - topAnchored.top) : 0;

      nav.style.bottom = "";
      nav.style.top = `${top}px`;
      nav.style.height = `${(anchorToBottom ? bottomAnchored : topAnchored).height}px`;
      placing = false;
    };

    const clearNavFrame = () => {
      if (!nav) {
        return;
      }

      nav.style.top = "";
      nav.style.bottom = "";
      nav.style.height = "";
    };

    const lock = () => {
      if (locked || !media.matches) {
        return;
      }

      lockedScrollY = window.scrollY;
      lockedPath = window.location.pathname;
      html.style.overflow = "hidden";
      body.style.overflow = "hidden";
      body.style.overscrollBehavior = "none";
      locked = true;
    };

    const unlock = () => {
      if (!locked) {
        return;
      }

      html.style.overflow = "";
      body.style.overflow = "";
      body.style.overscrollBehavior = "";
      const previousScrollBehavior = html.style.scrollBehavior;
      html.style.scrollBehavior = "auto";
      const samePage = window.location.pathname === lockedPath;
      const target = samePage ? lockedScrollY : 0;

      if (window.scrollY !== target) {
        window.scrollTo(0, target);
      }

      html.style.scrollBehavior = previousScrollBehavior;
      locked = false;
    };

    const onTouchMove = (event) => {
      const nav = navRef.current;

      if (nav?.contains(event.target) && nav.scrollHeight > nav.clientHeight + 1) {
        return;
      }

      event.preventDefault();
    };

    const onMediaChange = () => {
      if (media.matches) {
        lock();
        placeNav();
        document.addEventListener("touchmove", onTouchMove, { passive: false });
        return;
      }

      document.removeEventListener("touchmove", onTouchMove);
      clearNavFrame();
      unlock();
    };

    onMediaChange();
    media.addEventListener("change", onMediaChange);
    window.visualViewport?.addEventListener("resize", placeNav);
    window.visualViewport?.addEventListener("scroll", placeNav);
    window.addEventListener("resize", placeNav);

    return () => {
      media.removeEventListener("change", onMediaChange);
      document.removeEventListener("touchmove", onTouchMove);
      window.visualViewport?.removeEventListener("resize", placeNav);
      window.visualViewport?.removeEventListener("scroll", placeNav);
      window.removeEventListener("resize", placeNav);
      clearNavFrame();
      unlock();
    };
  }, [isNavOpen]);

  return (
    <nav
      ref={navRef}
      className={`${styles.navContainer}${isNavOpen ? ` ${styles.open}` : ""}`}
      aria-expanded={isNavOpen}
    >
      <div className={styles.navContent}>
        {children}
        <InfoNav
          instagramHref={instagramHref}
          youtubeHref={youtubeHref}
          isLoggedIn={isLoggedIn}
        />
      </div>
      <div className={styles.navActions}>
        <SearchNav />
        <NavButton />
        <NavCloseButton />
      </div>
    </nav>
  );
}
