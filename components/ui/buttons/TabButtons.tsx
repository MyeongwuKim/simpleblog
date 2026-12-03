"use client";

import { usePathname } from "next/navigation";
import Link, { useLinkStatus } from "next/link";
import type { ComponentProps, CSSProperties } from "react";
import PillNav from "@/components/ui/vendor/react-bits/PillNav";

const tabList = [
  { label: "게시글", href: "/" },
  { label: "컬렉션", href: "/collections" },
  { label: "포트폴리오", href: "/portfolio" },
  { label: "방명록", href: "/comments" },
];

/** Next.js가 클릭한 링크의 응답을 기다리는 동안 현재 페이지와 별개로 진행 상태를 표시한다. */
function TabPendingIndicator() {
  const { pending } = useLinkStatus();
  return pending ? <span className="studio-nav-pending" role="status" aria-label="페이지 이동 중" aria-busy="true" /> : null;
}

function TabLink({ children, ...props }: ComponentProps<typeof Link>) {
  return <Link {...props} prefetch={true}>{children}<TabPendingIndicator /></Link>;
}

/** 현재 주소에 대응하는 메뉴에 활성 영역을 표시한다. 호버로 활성 영역이 이동하지 않고, 실제 Next.js 링크 이동에 맞춰 애니메이션한다. */
export default function CustomTabs() {
  const pathname = usePathname();
  const activeHref = tabList.find((tab) => tab.href === "/"
    ? pathname === "/" || pathname.startsWith("/post/")
    : pathname === tab.href || pathname.startsWith(`${tab.href}/`))?.href;

  return <PillNav
    items={tabList}
    linkComponent={TabLink}
    activeHref={activeHref ?? ""}
    theme="light"
    layout="joined"
    surface="solid"
    size="md"
    itemStyle="plain"
    hoverEffect="none"
    indicator="pill"
    style={{
      // CSS 테마 토큰을 직접 참조하므로 초기 렌더링과 테마 전환에서도 메뉴 색이 본문과 일치한다.
      "--pn-surface": "var(--color-background2)",
      "--pn-solid": "var(--color-background2)",
      "--pn-pill": "var(--color-text1)",
      "--pn-pill-ink": "var(--color-bg-page2)",
      "--pn-text": "var(--color-text2)",
      "--pn-strong": "var(--color-text1)",
      "--pn-ring": "var(--color-text5)",
      "--pn-shadow": "none",
      "--pn-pill-shadow": "none",
      "--pn-rim": "transparent",
      "--pn-edge": "var(--color-border1)",
    } as CSSProperties}
    intro={false}
    collapse="never"
    ariaLabel="블로그 메뉴"
    className="studio-pill-nav"
  />;
}
