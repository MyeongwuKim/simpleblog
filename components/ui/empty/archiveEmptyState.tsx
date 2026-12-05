import { FiBriefcase, FiEdit3, FiFileText, FiFolder, FiMessageSquare, FiSearch } from "react-icons/fi";

const icons = {
  post: FiFileText,
  collection: FiFolder,
  portfolio: FiBriefcase,
  guestbook: FiMessageSquare,
  draft: FiEdit3,
  search: FiSearch,
} as const;

export type ArchiveEmptyStateProps = {
  kind: keyof typeof icons;
  title: string;
  description?: string;
};

/** 조회가 성공했지만 표시할 항목이 없을 때 콘텐츠에 맞는 아이콘과 공통 안내를 제공한다. */
export default function ArchiveEmptyState({ kind, title, description }: ArchiveEmptyStateProps) {
  const Icon = icons[kind];
  return <div className="archive-empty-state" role="status">
    <div className="archive-empty-icon" aria-hidden="true"><Icon /></div>
    <p className="archive-empty-title">{title}</p>
    {description && <p className="archive-empty-description">{description}</p>}
  </div>;
}
