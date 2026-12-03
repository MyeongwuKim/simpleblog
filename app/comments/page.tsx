import { CommentList } from "@/components/layout/InfiniteScroll/commentList";
import CommentsLayout from "@/app/comments/_components/commentsLayout";
import PageHeading from "@/components/layout/pageHeading";
import { Suspense } from "react";
import { TempItemSkeleton } from "@/components/ui/skeleton";
import { getCommentsPage } from "@/app/lib/server/commentList";

// 새 방문 기록을 빌드 시점에 고정하지 않고 요청마다 조회한다.
export const dynamic = "force-dynamic";

/** 공통 목록 제목 아래에 로그인 상태별 작성 폼과 방명록 목록을 표시한다. */
export default async function Comments() {
  return (
    <section className="listing-page archive-guestbook-page" aria-labelledby="guestbook-title">
      <PageHeading id="guestbook-title" title="방명록" />
      <div className="guestbook-content archive-guestbook-layout">
        <section className="archive-guestbook-compose" aria-labelledby="archive-compose-title">
          <h2 id="archive-compose-title">기록 남기기</h2>
          <CommentsLayout />
        </section>
        <section className="archive-guestbook-notes" aria-labelledby="archive-notes-title">
          <h2 id="archive-notes-title">방문 기록</h2>
          <Suspense fallback={<div className="comment-list" role="status" aria-label="방명록 불러오는 중" aria-busy="true">{Array.from({ length: 3 }, (_, index) => <div className="h-[170px]" key={index}><TempItemSkeleton /></div>)}</div>}>
            <InitialCommentList />
          </Suspense>
        </section>
      </div>
    </section>
  );
}

/** 방문 기록은 서버에서 먼저 제공하고 실패했을 때는 기존 클라이언트 목록 API로 조회한다. */
async function InitialCommentList() {
  const firstPage = await getCommentsPage().catch((error: unknown) => {
    console.error("첫 방명록 조회 실패", error);
    return undefined;
  });
  return <CommentList firstPage={firstPage} firstPageUpdatedAt={firstPage ? Date.now() : undefined} />;
}
