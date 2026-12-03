import type { Metadata } from "next";
import ProjectShowcase from "../_components/projectShowcase";
import PageHeading from "@/components/layout/pageHeading";
import { getPublicPortfolioPage, getPublicPortfolioProject } from "../_lib/projectRepository";
import { isPortfolioId } from "../_lib/projectInput";
import "../portfolio.css";

export const metadata: Metadata = {
  title: "북마크 블로그 | 포트폴리오",
  description: "직접 개발한 프로젝트의 기능과 구현 내용을 둘러보세요.",
};

/** 공개 첫 페이지는 서버 캐시에서 조회하고 작성자 메뉴는 클라이언트의 세션 정보로 표시한다. 상세 공유 주소가 첫 묶음 밖이면 해당 공개 프로젝트만 추가 조회한다. */
export default async function PortfolioPage({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  const [{ project: projectId }, firstPage] = await Promise.all([searchParams, getPublicPortfolioPage()]);
  const validId = typeof projectId === "string" && (isPortfolioId(projectId) || (process.env.NEXT_PUBLIC_DEMO === "true" && /^[\w-]{1,100}$/.test(projectId)));
  const initialSelectedProject = validId && !firstPage.data.some((project) => project.id === projectId) ? await getPublicPortfolioProject(projectId) : null;
  return (
    <section className="listing-page portfolio-page archive-portfolio-page" aria-labelledby="portfolio-title">
      <PageHeading id="portfolio-title" title="포트폴리오" meta={`프로젝트 ${firstPage.total}개`} />
      <ProjectShowcase firstPage={firstPage} initialSelectedProject={initialSelectedProject} />
    </section>
  );
}
