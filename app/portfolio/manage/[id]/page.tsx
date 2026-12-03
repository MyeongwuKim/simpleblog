import AdminWorkspace from "@/components/layout/adminWorkspace";
import PortfolioEditor from "../../_components/portfolioEditor";
import { getManagedPortfolioProject } from "../../_lib/projectRepository";
import { isPortfolioId } from "../../_lib/projectInput";
import { notFound } from "next/navigation";

/** 선택한 프로젝트 한 건의 최신 저장 데이터를 수정 폼에 전달한다. */
export default async function PortfolioEditPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string }> }) {
  const [{ id }, { from }] = await Promise.all([params, searchParams]);
  if (!isPortfolioId(id)) return notFound();
  const project = await getManagedPortfolioProject(id);
  if (!project) return notFound();
  return <AdminWorkspace active="portfolio" title="포트폴리오 수정" description="프로젝트 정보와 전시 여부를 변경하세요."><PortfolioEditor project={project} returnToDetail={from === "detail"} /></AdminWorkspace>;
}
