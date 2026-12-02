import type { ReactNode } from "react";
import PageHeading from "./pageHeading";

const headings = {
  settings: { title: "설정", description: "블로그 프로필과 연결된 정보, 태그를 관리합니다." },
  drafts: { title: "임시글", description: "작성 중인 기록을 이어서 완성하세요." },
  portfolio: { title: "포트폴리오 관리", description: "전시할 프로젝트의 등록, 수정과 공개 상태를 관리합니다." },
} as const;

/** 설정·임시글·포트폴리오 화면에 공통 제목과 본문 배치를 제공한다. 기능 간 이동은 계정 메뉴에서 처리한다. */
export default function AdminWorkspace({ active, children, title, description }: { active: keyof typeof headings; children: ReactNode; title?: string; description?: string }) {
  const heading = headings[active];
  return <section className="listing-page archive-admin-page" aria-labelledby="admin-page-title">
    <PageHeading id="admin-page-title" title={title ?? heading.title} description={description ?? heading.description} />
    <div className="archive-admin-content">{children}</div>
  </section>;
}
