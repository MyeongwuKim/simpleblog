/** 공개 여부와 별개로 프로젝트의 진행 상태를 표시한다. */
export default function ProjectStatus({ isCompleted, id }: { isCompleted: boolean; id?: string }) {
  return <span id={id} className="portfolio-status" data-completed={isCompleted}>{isCompleted ? "완료" : "진행 중"}</span>;
}
