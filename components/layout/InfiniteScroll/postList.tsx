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
      emptyMessage="작성된 글이 없습니다."
      refetchOnMount="always"
    />
  );
}
