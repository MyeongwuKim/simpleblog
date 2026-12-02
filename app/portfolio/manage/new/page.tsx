import AdminWorkspace from "@/components/layout/adminWorkspace";
import PortfolioEditor from "../../_components/portfolioEditor";

export default function PortfolioNewPage() {
  return <AdminWorkspace active="portfolio" title="포트폴리오 등록" description="프로젝트의 소개와 실제 화면을 작성하세요."><PortfolioEditor /></AdminWorkspace>;
}
