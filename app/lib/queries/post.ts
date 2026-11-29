import { queryOptions } from "@tanstack/react-query";
import { fetchPostContentByPostId } from "../fetchers/post";

/** 글 상세와 수정 화면의 서버 prefetch 및 클라이언트 조회가 같은 키를 사용한다. */
export function postDetailQuery(postId: string) {
  return queryOptions({
    queryKey: ["post", postId] as const,
    queryFn: () => fetchPostContentByPostId(postId),
  });
}
