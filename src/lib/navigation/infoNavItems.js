export const INFO_NAV_ITEMS = [
  {
    href: "/about",
    label: "About Crit",
    activeLabel: "크릿 소개",
  },
  {
    href: "/notice",
    label: "Notice",
    activeLabel: "공지사항",
  },
  {
    href: "/submission",
    label: "Submission",
    activeLabel: "투고 안내",
  },
  {
    href: "/subscription",
    label: "Subscription",
    activeLabel: "구독 회원 가입",
  },
  {
    href: "/login",
    label: "Login",
    activeLabel: "로그인",
  },
];

export const MYPAGE_NAV_ITEM = {
  href: "/mypage",
  label: "My Page",
  activeLabel: "내 정보",
};

const PRIVACY_NAV_ITEM = {
  href: "/privacy",
  label: "Privacy",
  activeLabel: "개인정보 수집 및 이용 동의",
};

export function getInfoNavItems(isLoggedIn) {
  return INFO_NAV_ITEMS.map((item) => {
    if (item.href === "/login") {
      return isLoggedIn ? MYPAGE_NAV_ITEM : item;
    }

    return item;
  });
}

const NAVIGATION_SUB_ITEMS = [
  INFO_NAV_ITEMS.find((item) => item.href === "/about"),
  INFO_NAV_ITEMS.find((item) => item.href === "/notice"),
  INFO_NAV_ITEMS.find((item) => item.href === "/submission"),
  INFO_NAV_ITEMS.find((item) => item.href === "/subscription"),
  INFO_NAV_ITEMS.find((item) => item.href === "/login"),
  MYPAGE_NAV_ITEM,
  PRIVACY_NAV_ITEM,
];

export function getNavigationSubTitle(pathname) {
  const item = NAVIGATION_SUB_ITEMS.find((entry) => {
    if (!entry) {
      return false;
    }

    if (entry.href === "/login") {
      return pathname === "/login";
    }

    return isInfoNavActive(pathname, entry.href);
  });

  return item?.activeLabel ?? null;
}

export function isInfoNavActive(pathname, href) {
  if (pathname === href) {
    return true;
  }

  return href !== "/" && pathname.startsWith(`${href}/`);
}

export function getInfoNavLabel(item, isActive) {
  if (isActive) {
    return item.activeLabel;
  }

  return item.label;
}
