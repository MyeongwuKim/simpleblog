import { CollectionList } from "@/components/layout/InfiniteScroll/collectionList";
import { Suspense } from "react";
import { CollectionCardSkeleton } from "@/components/ui/skeleton";
import { getCollectionFeedPage } from "@/app/lib/server/collectionFeed";

// 공개 목록의 최신 데이터는 요청마다 조회하며, 목록 영역만 스트리밍한다.
export const dynamic = "force-dynamic";

/** 컬렉션 표지·이름·글 개수로 주제별 묶음을 탐색한다. 상세 글 목록은 선택한 컬렉션에서 읽는다. */
export default function Collections() {
  return (
    <section className="listing-page archive-collections-page" aria-labelledby="collection-index-title">
      <h1 id="collection-index-title" className="sr-only">컬렉션</h1>
      <p className="archive-collection-toolbar listing-heading-meta">최근 업데이트순</p>
      <div className="archive-shelf">
        <Suspense fallback={<div className="collection-grid" role="status" aria-label="컬렉션 불러오는 중" aria-busy="true">{Array.from({ length: 4 }, (_, index) => <CollectionCardSkeleton key={index} />)}</div>}>
          <InitialCollectionList />
        </Suspense>
      </div>
    </section>
  );
}

/** 첫 묶음을 서버에서 읽어 초기 목록 API 요청을 생략한다. 실패 시 기존 클라이언트 조회 및 재시도 흐름을 유지한다. */
async function InitialCollectionList() {
  const firstPage = await getCollectionFeedPage().catch((error: unknown) => {
    console.error("첫 컬렉션 목록 조회 실패", error);
    return undefined;
  });
  return <CollectionList firstPage={firstPage} firstPageUpdatedAt={firstPage ? Date.now() : undefined} />;
}
