"use client";

import { fetchPosts, type PostListItemData } from "@/app/lib/fetchers/post";
import type { FetchPage } from "@/app/lib/fetchers/types";
import { postListKey, type PostListFilters } from "@/app/lib/queries/post";
import PostCardItem from "@/components/ui/items/postCardItem";
import { PostListSkeleton } from "@/components/ui/skeleton";
import InfiniteScrollList from "./infiniteScrollList";

/** 홈에서 받은 첫 페이지를 표시하고, 이후에도 같은 태그·기간으로 공개 글을 조회한다. */
export function PostList({
  filters,
  firstPage,
}: {
  filters: PostListFilters;
  firstPage?: FetchPage<PostListItemData>;
}) {
  return (
    <InfiniteScrollList
      queryKey={postListKey(filters)}
      firstPage={firstPage}
      fetchPage={(cursor) => fetchPosts(cursor, filters)}
      renderItem={(item) => <PostCardItem key={item.id} {...item} />}
      skeleton={PostListSkeleton}
      layout="post-list"
      emptyState={filters.tag || filters.datetype
        ? { kind: "search", title: "조건에 맞는 게시글이 없습니다.", description: "다른 태그나 기간으로 다시 찾아보세요." }
        : { kind: "post", title: "아직 등록된 게시글이 없습니다.", description: "새로운 개발 기록이 등록되면 이곳에 표시됩니다." }}
      refetchOnMount="always"
    />
  );
}
