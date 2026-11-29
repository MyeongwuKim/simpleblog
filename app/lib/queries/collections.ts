import { queryOptions } from "@tanstack/react-query";
import {
  fetchCollectionDetail,
  fetchCollectionPostList,
} from "../fetchers/collections";

const staleTime = 600 * 1000;

/** 접두사로 무효화하면 해당 컬렉션 상세와 글 상세 안의 목록이 모두 갱신 대상이 된다. */
export const collectionDetailKey = (collectionId: string) =>
  ["collections", collectionId] as const;

/** 컬렉션 상세의 제목과 각 글의 작성일·미리보기를 조회한다. */
export function collectionDetailQuery(collectionId: string) {
  return queryOptions({
    queryKey: collectionDetailKey(collectionId),
    queryFn: () => fetchCollectionDetail(collectionId),
    staleTime,
  });
}

/** 글 상세에서 이동에 쓰는 글 ID·제목·주소를 상세 데이터와 별도 키에 저장한다. */
export function collectionPostsQuery(collectionId: string) {
  return queryOptions({
    queryKey: [...collectionDetailKey(collectionId), "posts"] as const,
    queryFn: () => fetchCollectionPostList(collectionId),
    staleTime,
  });
}
