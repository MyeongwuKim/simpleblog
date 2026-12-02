import type { Metadata } from "next";
import ProjectShowcase from "./_components/projectShowcase";
import PageHeading from "@/components/layout/pageHeading";
import { getPublicPortfolioProjects } from "./_lib/projectRepository";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/authOptions";
import Link from "next/link";
import { FiPlus, FiSettings } from "react-icons/fi";
import "./portfolio.css";

export const metadata: Metadata = {
  title: "북마크 블로그 | 포트폴리오",
  description: "직접 개발한 프로젝트의 기능과 구현 내용을 둘러보세요.",
};

/** 블로그 메뉴 → 포트폴리오. 프로젝트 카드 목록을 전시하고 선택한 카드의 상세 소개를 연다. */
export default async function PortfolioPage() {
  const [projects, session] = await Promise.all([getPublicPortfolioProjects(), getServerSession(authOptions)]);
  return (
    <section className="listing-page portfolio-page archive-portfolio-page" aria-labelledby="portfolio-title">
      <PageHeading id="portfolio-title" title="포트폴리오" description="직접 개발한 프로젝트와 작업 기록." meta={`프로젝트 ${projects.length}개`} />
      {session?.user && <div className="portfolio-owner-actions"><Link className="archive-settings-secondary" href="/portfolio/manage"><FiSettings aria-hidden="true" /> 관리</Link><Link className="archive-start-reading" href="/portfolio/manage/new"><FiPlus aria-hidden="true" /> 프로젝트 등록</Link></div>}
      <ProjectShowcase projects={projects} />
    </section>
  );
}
