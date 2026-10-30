"use client";

import { useRouter, usePathname } from "next/navigation";
import { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";
import "./tabButtons.css";

const tabList = [
  { title: "게시글", pathname: "/" },
  { title: "컬렉션", pathname: "/collections" },
  { title: "방명록", pathname: "/comments" },
];

/** 경로에 맞는 메뉴를 표시하고 같은 layoutId의 밑줄을 새 탭 위치로 이동한다. 모션 줄이기 설정에서는 즉시 바꾼다. */
export default function CustomTabs() {
  const router = useRouter();
  const pathname = usePathname();
  const indicatorId = useId();
  const reduceMotion = useReducedMotion();
  return (
    <nav className="blog-nav" aria-label="블로그 메뉴">
      {tabList.map((tab) => {
        const isActive = tab.pathname === "/"
          ? pathname === "/" || pathname.startsWith("/post/")
          : pathname.startsWith(tab.pathname);
        return (
          <button key={tab.pathname} type="button"
            aria-current={isActive ? "page" : undefined}
            onClick={() => router.push(tab.pathname)}>
            {tab.title}
            {isActive && <motion.span
              aria-hidden="true"
              className="blog-nav-indicator"
              layoutId={indicatorId}
              initial={false}
              transition={{ layout: { duration: reduceMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] } }}
            />}
          </button>
        );
      })}
    </nav>
  );
}
