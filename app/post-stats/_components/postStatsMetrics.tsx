import { Skeleton } from "@/components/ui/skeleton";

const metrics = [
  { key: "total", label: "전체 조회" },
  { key: "today", label: "오늘" },
  { key: "yesterday", label: "어제" },
] as const;

/** 조회수 세 항목을 같은 위치에 표시하며 불러오는 동안 숫자 영역만 스켈레톤으로 대체한다. */
export default function PostStatsMetrics({ stats, isLoading }: { stats?: PostStatsType; isLoading: boolean }) {
  return <dl className="stats-metrics" aria-label="조회수" aria-busy={isLoading}>
    {metrics.map(({ key, label }) => <StatMetric key={key} label={label} value={stats?.[key]} isLoading={isLoading} />)}
  </dl>;
}

/** 한 기간의 조회수를 천 단위 구분자로 표시한다. 값이 0인 경우에도 생략하지 않는다. */
function StatMetric({ label, value, isLoading }: { label: string; value?: number; isLoading: boolean }) {
  return <div className="stats-metric">
    <dt>{label}</dt>
    <dd>{isLoading ? <Skeleton className="h-10 w-16" /> : <>{(value ?? 0).toLocaleString("ko-KR")}<span>회</span></>}</dd>
  </div>;
}
