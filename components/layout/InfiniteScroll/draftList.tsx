"use client";

import { fetchTempPosts } from "@/app/lib/fetchers/post";
import TempItem from "@/components/ui/items/tempItem";
import { DraftItemSkeleton } from "@/components/ui/skeleton";
import InfiniteScrollList from "./infiniteScrollList";

/** 작성 중인 임시글을 기존 인증 API에서 커서 단위로 조회한다. */
export function DraftList() {
  return (
    <InfiniteScrollList
      queryKey={["temp"]}
      fetchPage={fetchTempPosts}
      renderItem={(item) => <TempItem key={item.id} {...item} />}
      skeleton={DraftItemSkeleton}
      layout="draft-list"
      emptyMessage="작성된 임시글이 없습니다."
    />
  );
}
