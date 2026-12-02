import { queryOptions } from "@tanstack/react-query";
import { fetchPostContentByPostId, type FetchParams } from "../fetchers/post";

export type PostListFilters = Pick<FetchParams, "tag" | "datetype">;

/** 기본 목록과 태그·기간별 목록이 공통 접두사로 캐시를 갱신할 수 있게 한다. */
export function postListKey(filters?: PostListFilters) {
  const key = ["post", "list"] as const;
  return filters && (filters.tag || filters.datetype) ? [...key, filters] as const : key;
}

/** 공개 상세와 수정 화면이 본문을 클라이언트에서 조회하고 캐시할 때 같은 키를 사용한다. */
export function postDetailQuery(postId: string) {
  return queryOptions({
    queryKey: ["post", postId] as const,
    queryFn: () => fetchPostContentByPostId(postId),
  });
}
