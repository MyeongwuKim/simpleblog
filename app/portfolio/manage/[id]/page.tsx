import AdminWorkspace from "@/components/layout/adminWorkspace";
import PortfolioEditor from "../../_components/portfolioEditor";
import { getManagedPortfolioProjects } from "../../_lib/projectRepository";
import { isPortfolioId } from "../../_lib/projectInput";
import { notFound } from "next/navigation";

/** 정적 프로젝트 및 이미 등록된 프로젝트의 실제 데이터를 수정 폼에 전달한다. */
export default async function PortfolioEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isPortfolioId(id)) return notFound();
  const project = (await getManagedPortfolioProjects()).find((item) => item.id === id);
  if (!project) return notFound();
  return <AdminWorkspace active="portfolio" title="포트폴리오 수정" description="프로젝트 정보와 전시 여부를 변경하세요."><PortfolioEditor project={project} /></AdminWorkspace>;
}
