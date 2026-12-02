"use client";

import { usePathname } from "next/navigation";
import Head from "./commonHead";
import { useHeaderVisibility } from "../providers/HeaderVisibilityProvider";
import { useAutoHideHeader } from "./hooks/useAutoHideHeader";
import CustomTabs from "../ui/buttons/TabButtons";

/** 글쓰기·로그인은 자체 화면을 사용한다. 글 상세와 설정·통계·임시글 관리에서는 블로그 메뉴를 숨긴다. 공개 목록은 공통 메뉴를 사용하고, 설정·임시글은 같은 콘텐츠 폭의 관리 레이아웃을 사용한다. */
export default function MainLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { showHead } = useHeaderVisibility();
  const isOverview = ["/", "/collections", "/comments"].includes(pathname);
  const isPortfolio = pathname === "/portfolio";
  const isPortfolioManage = pathname === "/portfolio/manage" || pathname.startsWith("/portfolio/manage/");
  const isReading = pathname.startsWith("/post/");
  const isSettings = pathname === "/setting" || pathname.startsWith("/setting/");
  const isStatistics = pathname.startsWith("/post-stats/");
  const isDrafts = pathname === "/temp" || pathname.startsWith("/temp/");
  const { headerRef, hiddenPixels } = useAutoHideHeader(`${pathname}:${showHead}`);

  if (pathname.startsWith("/write") || pathname.startsWith("/auth")) {
    return <>{children}</>;
  }
  if (!showHead) {
    return <div className="headerless-layout">{children}</div>;
  }
  return (
    <>
      <a className="skip-link" href="#main-content">본문으로 이동</a>
      <header ref={headerRef} className="blog-header studio-header" style={{ transform: `translateY(-${hiddenPixels}px)` }}>
        <Head navigation={!isReading && !isSettings && !isStatistics && !isDrafts && !isPortfolioManage ? <CustomTabs /> : undefined} />
      </header>
      <main id="main-content" className={`blog-main ${isPortfolio ? "studio-main portfolio-main" : isOverview || isSettings || isDrafts || isPortfolioManage ? "studio-main" : ""}`}>{children}</main>
      <footer className="blog-footer">© 북마크블로그</footer>
    </>
  );
}
