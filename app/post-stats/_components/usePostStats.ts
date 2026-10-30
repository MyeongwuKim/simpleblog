"use client";

import { useQuery } from "@tanstack/react-query";

/** 글의 전체·오늘·어제 조회수를 10분간 캐시한다. 조회 실패 시 오류 상태와 재시도 함수를 제공한다. */
export function usePostStats(postId: string) {
  return useQuery<QueryResponse<PostStatsType>, Error>({
    queryKey: ["poststats", postId],
    queryFn: async () => {
      const response = await fetch(`/api/post/${postId}/view`, { cache: "no-store" });
      const result: QueryResponse<PostStatsType> = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "조회수를 불러오지 못했습니다.");
      return result;
    },
    staleTime: 600 * 1000,
  });
}
