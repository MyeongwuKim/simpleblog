import ArchiveEmptyState from "@/components/ui/empty/archiveEmptyState";
import AdminWorkspace from "@/components/layout/adminWorkspace";
import { getManagedPortfolioSummaries } from "../_lib/projectRepository";
import Link from "next/link";
import ProjectPeriod from "../_components/projectPeriod";
import ProjectStatus from "../_components/projectStatus";
import PortfolioThumbnail from "../_components/portfolioThumbnail";
import PortfolioDeleteButton from "../_components/portfolioDeleteButton";
import PortfolioAuthorLink from "../_components/portfolioAuthorLink";
import { FiArrowUpRight, FiPlus, FiEdit2 } from "react-icons/fi";

/** 등록된 포트폴리오와 공개 여부와 진행 상태를 표시하고 등록·수정·삭제 진입점을 제공한다. */
export default async function PortfolioManagePage() {
  const projects = await getManagedPortfolioSummaries();
  return <AdminWorkspace active="portfolio">
    <div className="portfolio-manager-toolbar"><span>{projects.length}개의 프로젝트</span><PortfolioAuthorLink className="archive-start-reading" href="/portfolio/manage/new" eager><FiPlus aria-hidden="true" /> 포트폴리오 등록</PortfolioAuthorLink></div>
    {!projects.length && <ArchiveEmptyState kind="portfolio" title="아직 등록된 프로젝트가 없습니다." description="프로젝트를 등록하고 포트폴리오를 구성해 보세요." />}
    <div className="portfolio-manager-list">{projects.map((project) => <article className="portfolio-manager-item" key={project.id}>
      <div className="portfolio-manager-cover">{project.poster ? <PortfolioThumbnail src={project.poster} alt="" width={168} height={106} /> : <span>대표 이미지 미등록</span>}</div>
      <div className="portfolio-manager-copy"><span className="portfolio-publication" data-published={project.isPublished}>{project.isPublished ? "공개" : "비공개"}</span> <ProjectStatus isCompleted={project.isCompleted} /><h2>{project.name}</h2><ProjectPeriod project={project} /><p>{project.description}</p></div>
      <div className="portfolio-manager-actions">
        <PortfolioAuthorLink href={`/portfolio/manage/${project.id}`} label={`${project.name} 수정`}><FiEdit2 aria-hidden="true" /> 수정</PortfolioAuthorLink>
        {!(process.env.NEXT_PUBLIC_DEMO === "true" && project.id === "simpleblog") && <PortfolioDeleteButton id={project.id} name={project.name} />}
      </div>
    </article>)}</div>
    <Link className="portfolio-manager-view" href="/portfolio">전시 화면 보기 <FiArrowUpRight aria-hidden="true" /></Link>
  </AdminWorkspace>;
}
