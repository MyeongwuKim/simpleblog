"use client";

import { fetchFeedCollections, type CollectionFeedItem } from "@/app/lib/fetchers/collections";
import type { FetchPage } from "@/app/lib/fetchers/types";
import CollectionCardItem from "@/components/ui/items/collectionCardItem";
import { CollectionCardSkeleton } from "@/components/ui/skeleton";
import InfiniteScrollList from "./infiniteScrollList";

/** 서버에서 받은 첫 컬렉션 묶음을 표시하고 이후 페이지는 기존 목록 API로 이어 읽는다. 첫 두 카드의 미리보기만 먼저 요청한다. */
export function CollectionList({ firstPage, firstPageUpdatedAt }: { firstPage?: FetchPage<CollectionFeedItem>; firstPageUpdatedAt?: number }) {
  return (
    <InfiniteScrollList
      queryKey={["collections"]}
      firstPage={firstPage}
      firstPageUpdatedAt={firstPageUpdatedAt}
      fetchPage={fetchFeedCollections}
      renderItem={(item, index) => <CollectionCardItem key={item.id} {...item} preloadPreview={index < 2} />}
      skeleton={CollectionCardSkeleton}
      layout="collection-grid"
      emptyState={{ kind: "collection", title: "아직 등록된 컬렉션이 없습니다.", description: "주제별로 모은 새로운 개발 기록을 기다려 주세요." }}
      staleTime={30 * 1000}
    />
  );
}
