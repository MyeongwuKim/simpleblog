"use client";

import { fetchComments, type CommentData } from "@/app/lib/fetchers/comments";
import type { FetchPage } from "@/app/lib/fetchers/types";
import CommentItem from "@/components/ui/items/commentItem";
import { TempItemSkeleton } from "@/components/ui/skeleton";
import InfiniteScrollList from "./infiniteScrollList";

function CommentSkeleton() {
  return (
    <div className="h-[170px]">
      <TempItemSkeleton />
    </div>
  );
}

/** 최초 방명록은 서버 응답에서 표시하고, 다음 페이지와 등록·삭제 후 갱신은 기존 React Query 목록을 사용한다. */
export function CommentList({ firstPage, firstPageUpdatedAt }: { firstPage?: FetchPage<CommentData>; firstPageUpdatedAt?: number }) {
  return (
    <InfiniteScrollList
      queryKey={["comments"]}
      firstPage={firstPage}
      firstPageUpdatedAt={firstPageUpdatedAt}
      fetchPage={fetchComments}
      renderItem={(item) => <CommentItem key={item.id} {...item} />}
      skeleton={CommentSkeleton}
      layout="comment-list"
      emptyState={{ kind: "guestbook", title: "아직 남겨진 방명록이 없습니다.", description: "첫 방문 기록을 남겨 주세요." }}
      staleTime={30 * 1000}
    />
  );
}
