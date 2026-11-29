import { queryOptions } from "@tanstack/react-query";
import { fetchPostContentByPostId } from "../fetchers/post";

/** 공개 상세와 수정 화면이 본문을 클라이언트에서 조회하고 캐시할 때 같은 키를 사용한다. */
export function postDetailQuery(postId: string) {
  return queryOptions({
    queryKey: ["post", postId] as const,
    queryFn: () => fetchPostContentByPostId(postId),
  });
}
