import type { ReactNode } from "react";
import "./pageHeading.css";

interface PageHeadingProps {
  id: string;
  title: string;
  description?: string;
  /** 제목 오른쪽에 정렬 안내 등 읽기 전용 보조 정보를 표시한다. */
  meta?: ReactNode;
}

/** 목록 화면의 한국어 제목·설명·보조 정보를 같은 크기와 간격으로 표시한다. id는 화면의 aria-labelledby에 연결한다. */
export default function PageHeading({
  id,
  title,
  description,
  meta,
}: PageHeadingProps) {
  return (
    <header className="listing-page-heading">
      <div className="listing-title-row">
        <h1 id={id}>{title}</h1>
        {meta && <div className="listing-heading-meta">{meta}</div>}
      </div>
      {description && <p>{description}</p>}
    </header>
  );
}
