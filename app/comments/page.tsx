import { CommentList } from "@/components/layout/InfiniteScroll/lists";
import CommentsLayout from "@/app/comments/_components/commentsLayout";
import PageHeading from "@/components/layout/pageHeading";

/** 공통 목록 제목 아래에 로그인 상태별 작성 폼과 방명록 목록을 표시한다. */
export default async function Comments() {
  return (
    <section className="listing-page archive-guestbook-page" aria-labelledby="guestbook-title">
      <PageHeading id="guestbook-title" title="방명록" description="편하게 이야기를 남겨주세요." />
      <div className="guestbook-content archive-guestbook-layout">
        <section className="archive-guestbook-compose" aria-labelledby="archive-compose-title">
          <h2 id="archive-compose-title">기록 남기기</h2>
          <CommentsLayout />
        </section>
        <section className="archive-guestbook-notes" aria-labelledby="archive-notes-title">
          <h2 id="archive-notes-title">방문 기록</h2>
          <CommentList />
        </section>
      </div>
    </section>
  );
}
