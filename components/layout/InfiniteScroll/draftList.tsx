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
      emptyState={{ kind: "draft", title: "아직 저장된 임시글이 없습니다.", description: "글을 임시 저장하면 이곳에서 이어서 작성할 수 있습니다." }}
    />
  );
}
