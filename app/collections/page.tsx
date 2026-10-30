import InfiniteScrollProvider from "@/components/layout/InfiniteScroll/infiniteScrollProvider";
import PageHeading from "@/components/layout/pageHeading";

/** 컬렉션 표지·이름·글 개수로 주제별 묶음을 탐색한다. 상세 글 목록은 선택한 컬렉션에서 읽는다. */
export default function Collections() {
  return (
    <section className="listing-page" aria-labelledby="collection-index-title">
      <PageHeading id="collection-index-title" title="컬렉션" description="주제별로 모은 글을 이어서 읽어보세요." meta="최근 업데이트순" />
      <InfiniteScrollProvider staleTime={30 * 1000} queryKey={["collections"]} type="collections" refetchOnMount={true} />
    </section>
  );
}
