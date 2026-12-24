import type { PortfolioProject } from "../projects";

type Period = Pick<PortfolioProject, "startMonth" | "endMonth" | "isCompleted">;

/** 기간이 없는 저장본은 표시를 생략하고 진행 중인 프로젝트만 현재까지로 표기한다. */
export default function ProjectPeriod({ project }: { project: Period }) {
  const { startMonth, endMonth, isCompleted } = project;
  if (!startMonth || (isCompleted && !endMonth)) return null;
  return <span className="portfolio-dates">
    <time dateTime={startMonth}>{startMonth.replace("-", ".")}</time>
    {" ~ "}
    {isCompleted && endMonth ? <time dateTime={endMonth}>{endMonth.replace("-", ".")}</time> : "현재"}
  </span>;
}
