"use client";

import { useCallback, useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { PORTFOLIO_QUERY_KEY, type PortfolioPageData } from "./pagination";

/** SSR 첫 묶음을 초기 데이터로 사용하고 이후에는 커서 API만 호출한다. 갤러리와 목록은 같은 묶음과 로딩 상태를 공유한다. */
export default function usePortfolioPages(firstPage: PortfolioPageData) {
  const query = useInfiniteQuery({
    queryKey: PORTFOLIO_QUERY_KEY,
    initialPageParam: null as string | null,
    initialData: { pages: [firstPage], pageParams: [null] },
    queryFn: async ({ pageParam, signal }): Promise<PortfolioPageData> => {
      const url = `/api/portfolio${pageParam ? `?cursor=${encodeURIComponent(pageParam)}` : ""}`;
      const response = await fetch(url, { signal });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "프로젝트를 불러오지 못했습니다.");
      return { data: result.data, nextCursor: result.nextCursor, total: result.total };
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    staleTime: 300_000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
  // 저장이나 정렬 변경이 겹쳐 페이지 경계에서 동일 ID가 반환되어도 카드가 중복되지 않는다.
  const projects = useMemo(() => [...new Map(query.data.pages.flatMap((page) => page.data).map((project) => [project.id, project])).values()], [query.data]);
  const { hasNextPage, isFetching, fetchNextPage } = query;
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetching) void fetchNextPage({ cancelRefetch: false });
  }, [hasNextPage, isFetching, fetchNextPage]);
  return { projects, total: query.data.pages[0].total, hasMore: hasNextPage, loading: query.isFetchingNextPage, error: query.isFetchNextPageError, loadMore };
}
