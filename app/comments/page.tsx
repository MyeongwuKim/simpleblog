import InfiniteScrollProvider from "@/components/layout/InfiniteScroll/infiniteScrollProvider";
import CommentsLayout from "@/app/comments/_components/commentsLayout";
import PageHeading from "@/components/layout/pageHeading";

/** 공통 목록 제목 아래에 로그인 상태별 작성 폼과 방명록 목록을 표시한다. */
export default async function Comments() {
  const queryKey = ["comments"];

  return (
    <section className="listing-page" aria-labelledby="guestbook-title">
      <PageHeading id="guestbook-title" title="방명록" description="편하게 이야기를 남겨주세요." />
      <CommentsLayout />
      <InfiniteScrollProvider
        staleTime={30 * 1000}
        queryKey={queryKey}
        type="comments"
      />
    </section>
  );
}
