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
  const placeNavRef = useRef(null);
  const isSearchOpenRef = useRef(isSearchOpen);
  isSearchOpenRef.current = isSearchOpen;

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

    let placing = false;
    let menuHeight = window.innerHeight;
    let searchFrameHeight = 0;
    let appliedFrame = "";
    const previousScrollBehavior = html.style.scrollBehavior;

    const placeNav = () => {
      if (!nav || !media.matches) {
        return;
      }

      if (placing) {
        return;
      }

      placing = true;

      const header = nav.closest("header");
      const viewport = window.visualViewport;
      const searchActive = isSearchOpenRef.current;
      const layoutHeight = window.innerHeight;
      const visualHeight = viewport?.height ?? layoutHeight;
      const offsetTop = viewport?.offsetTop ?? 0;
      const offsetLeft = viewport?.offsetLeft ?? 0;
      // Layout viewport minus the visible viewport. The on-screen keyboard
      // opens this gap; the address bar usually resizes innerHeight instead.
      const covered = Math.max(0, layoutHeight - offsetTop - visualHeight);

      let height = layoutHeight;
      let top = 0;
      let left = 0;
      let width = "100%";

      if (searchActive) {
        if (!searchFrameHeight) {
          searchFrameHeight = menuHeight;
        }

        if (covered < 16) {
          searchFrameHeight = layoutHeight;
          menuHeight = layoutHeight;
        }

        height = searchFrameHeight;
        top = offsetTop;
        left = offsetLeft;
      } else {
        searchFrameHeight = 0;

        if (covered >= 16 || Math.abs(offsetTop) >= 16) {
          height = visualHeight;
          top = offsetTop;
          left = offsetLeft;
        } else {
          height = layoutHeight;
        }

        menuHeight = height;
      }

      if (top !== 0 || left !== 0) {
        width = `${Math.round(viewport?.width ?? window.innerWidth)}px`;
      }

      const frame = `${Math.round(height)}|${Math.round(top)}|${Math.round(left)}|${width}`;

      if (frame === appliedFrame) {
        placing = false;
        return;
      }

      appliedFrame = frame;

      if (header) {
        header.style.position = "fixed";
        header.style.right = "auto";
        header.style.bottom = "auto";
        header.style.width = width;
        header.style.margin = "0px";
        header.style.padding = "0px";
        header.style.zIndex = "200";
        header.style.left = `${Math.round(left)}px`;
        header.style.top = `${Math.round(top)}px`;
        header.style.height = `${Math.round(height)}px`;
      }

      nav.style.position = "absolute";
      nav.style.top = "0px";
      nav.style.right = "0px";
      nav.style.bottom = "0px";
      nav.style.left = "0px";
      nav.style.width = "100%";
      nav.style.height = "100%";
      nav.style.marginTop = "0px";
      placing = false;
    };

    const clearNavFrame = () => {
      const header = nav?.closest("header");

      if (header) {
        header.style.position = "";
        header.style.top = "";
        header.style.right = "";
        header.style.bottom = "";
        header.style.left = "";
        header.style.width = "";
        header.style.height = "";
        header.style.margin = "";
        header.style.padding = "";
        header.style.zIndex = "";
      }

      if (!nav) {
        return;
      }

      nav.style.position = "";
      nav.style.top = "";
      nav.style.right = "";
      nav.style.bottom = "";
      nav.style.left = "";
      nav.style.width = "";
      nav.style.height = "";
      nav.style.marginTop = "";
    };

    const lock = () => {
      if (locked || !media.matches) {
        return;
      }

      lockedScrollY = window.scrollY;
      lockedPath = window.location.pathname;
      html.style.scrollBehavior = "auto";
      html.style.overflow = "hidden";
      body.style.position = "fixed";
      body.style.top = `-${lockedScrollY}px`;
      body.style.left = "0px";
      body.style.right = "0px";
      body.style.width = "100%";
      body.style.overflow = "hidden";
      body.style.overscrollBehavior = "none";
      locked = true;
    };

    const unlock = () => {
      if (!locked) {
        return;
      }

      html.style.overflow = "";
      body.style.position = "";
      body.style.top = "";
      body.style.left = "";
      body.style.right = "";
      body.style.width = "";
      body.style.overflow = "";
      body.style.overscrollBehavior = "";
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
      let node = event.target instanceof Element ? event.target : null;

      while (node && nav?.contains(node)) {
        if (node.scrollHeight > node.clientHeight + 1) {
          const overflowY = getComputedStyle(node).overflowY;

          if (overflowY === "auto" || overflowY === "scroll") {
            return;
          }
        }

        node = node.parentElement;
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

    placeNavRef.current = placeNav;
    onMediaChange();
    media.addEventListener("change", onMediaChange);
    window.visualViewport?.addEventListener("resize", placeNav);
    window.visualViewport?.addEventListener("scroll", placeNav);
    window.addEventListener("resize", placeNav);

    return () => {
      placeNavRef.current = null;
      media.removeEventListener("change", onMediaChange);
      document.removeEventListener("touchmove", onTouchMove);
      window.visualViewport?.removeEventListener("resize", placeNav);
      window.visualViewport?.removeEventListener("scroll", placeNav);
      window.removeEventListener("resize", placeNav);
      clearNavFrame();
      unlock();
    };
  }, [isNavOpen]);

  useLayoutEffect(() => {
    placeNavRef.current?.();
  }, [isSearchOpen]);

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
