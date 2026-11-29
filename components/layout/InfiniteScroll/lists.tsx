"use client";

import { fetchFeedCollections } from "@/app/lib/fetchers/collections";
import { fetchComments } from "@/app/lib/fetchers/comments";
import { fetchPosts, fetchTempPosts, type FetchParams, type PostListItemData } from "@/app/lib/fetchers/post";
import type { FetchPage } from "@/app/lib/fetchers/types";
import CollectionCardItem from "@/components/ui/items/collectionCardItem";
import CommentItem from "@/components/ui/items/commentItem";
import PostCardItem from "@/components/ui/items/postCardItem";
import TempItem from "@/components/ui/items/tempItem";
import {
  CollectionCardSkeleton,
  DraftItemSkeleton,
  PostListSkeleton,
  TempItemSkeleton,
} from "@/components/ui/skeleton";
import InfiniteScrollList from "./infiniteScrollList";

type PostListFilters = Pick<FetchParams, "tag" | "datetype">;

/** 홈에서 받은 첫 페이지를 표시하고, 이후에도 같은 태그·기간으로 공개 글을 조회한다. */
export function PostList({
  filters,
  firstPage,
}: {
  filters: PostListFilters;
  firstPage?: FetchPage<PostListItemData>;
}) {
  const queryKey = filters.tag || filters.datetype ? ["post", filters] : ["post"];

  return (
    <InfiniteScrollList
      queryKey={queryKey}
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

export function CollectionList() {
  return (
    <InfiniteScrollList
      queryKey={["collections"]}
      fetchPage={fetchFeedCollections}
      renderItem={(item) => <CollectionCardItem key={item.id} {...item} />}
      skeleton={CollectionCardSkeleton}
      layout="collection-grid"
      emptyMessage="작성된 컬렉션이 없습니다."
      staleTime={30 * 1000}
    />
  );
}

function CommentSkeleton() {
  return (
    <div className="h-[170px]">
      <TempItemSkeleton />
    </div>
  );
}

export function CommentList() {
  return (
    <InfiniteScrollList
      queryKey={["comments"]}
      fetchPage={fetchComments}
      renderItem={(item) => <CommentItem key={item.id} {...item} />}
      skeleton={CommentSkeleton}
      layout="comment-list"
      emptyMessage="작성된 댓글이 없습니다."
      staleTime={30 * 1000}
    />
  );
}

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
