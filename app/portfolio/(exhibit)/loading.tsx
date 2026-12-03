import PageHeading from "@/components/layout/pageHeading";
import { Skeleton } from "@/components/ui/skeleton";

/** 프로젝트와 인증 상태 조회가 완료되기 전에 포트폴리오 제목과 전시 공간을 표시한다. */
export default function PortfolioLoading() {
  return <section className="listing-page archive-portfolio-page" aria-labelledby="portfolio-title">
    <PageHeading id="portfolio-title" title="포트폴리오" />
    <div role="status" aria-label="프로젝트 불러오는 중" aria-busy="true" className="space-y-4">
      <div className="flex justify-end"><Skeleton className="h-11 w-36" /></div>
      <Skeleton className="w-full min-h-[320px] md:min-h-[420px]" rounded="rounded-xl" />
    </div>
  </section>;
}
