import NoPostIcon from "@/components/ui/icon/noPostIcon";
import {
  type InfiniteData,
  type QueryKey,
  useInfiniteQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { type ComponentType, type ReactNode, useEffect } from "react";
import { useInView } from "react-intersection-observer";

interface InfiniteScrollListProps<T> {
  queryKey: QueryKey;
  fetchPage: (cursor: string | undefined) => Promise<InfiniteResponse<T>>;
  /** 서버에서 조회한 첫 페이지. 제공되면 캐시가 비어 있을 때 목록을 이 페이지로 시작한다. */
  firstPage?: InfiniteResponse<T>;
  /** 서버가 첫 페이지를 조회한 시각(ms). 사전 로딩된 응답이 오래됐으면 staleTime에 따라 다시 조회한다. */
  firstPageUpdatedAt?: number;
  renderItem: (item: T, index: number) => ReactNode;
  skeleton: ComponentType;
  layout: string;
  emptyMessage: string;
  staleTime?: number;
  refetchOnMount?: boolean | "always";
}

class PageResponseError extends Error {}

/** 목록 하단이 보이면 다음 페이지를 조회하고, 실패한 요청은 다시 시도 버튼으로 재개한다. */
export default function InfiniteScrollList<T>({
  queryKey,
  fetchPage,
  firstPage,
  firstPageUpdatedAt,
  renderItem,
  skeleton: Skeleton,
  layout,
  emptyMessage,
  staleTime = 5 * 60 * 1000,
  refetchOnMount = true,
}: InfiniteScrollListProps<T>) {
  const queryClient = useQueryClient();
  const defaultRetry = queryClient.getDefaultOptions().queries?.retry ?? 3;
  const query = useInfiniteQuery<
    InfiniteResponse<T>,
    Error,
    InfiniteData<InfiniteResponse<T>>,
    QueryKey,
    string | undefined
  >({
    queryKey,
    initialPageParam: undefined,
    initialData: firstPage ? { pages: [firstPage], pageParams: [undefined] } : undefined,
    initialDataUpdatedAt: firstPageUpdatedAt,
    queryFn: async ({ pageParam }) => {
      const page = await fetchPage(pageParam);
      if (!page.ok) {
        throw new PageResponseError(page.error || "목록을 불러오지 못했습니다.");
      }
      return page;
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    gcTime: 10 * 60 * 1000,
    staleTime,
    refetchOnMount,
    // API가 실패를 응답하면 다시 시도 버튼을 바로 표시하고, 통신 예외는 공통 정책을 따른다.
    retry: (failureCount, error) => {
      if (error instanceof PageResponseError) return false;
      if (typeof defaultRetry === "function") return defaultRetry(failureCount, error);
      return typeof defaultRetry === "boolean" ? defaultRetry : failureCount < defaultRetry;
    },
  });
  const { ref, inView } = useInView({ threshold: 0.5 });
  const {
    data,
    error,
    isLoading,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = query;

  const shouldFetchNextPage = inView && hasNextPage && !isFetching && !error;
  useEffect(() => {
    if (shouldFetchNextPage && document.documentElement.scrollHeight > window.innerHeight) {
      void fetchNextPage();
    }
  }, [shouldFetchNextPage, fetchNextPage]);

  const items = data?.pages.flatMap((page) => page.data) ?? [];
  const placeholders = (isLoading || isFetchingNextPage) &&
    Array.from({ length: 12 }, (_, index) => <Skeleton key={index} />);
  const retry = isFetchNextPageError ? fetchNextPage : refetch;

  return (
    <div className="relative">
      <div className={layout}>
        {isLoading && placeholders}
        {items.map(renderItem)}
        {items.length > 0 && <div ref={ref} className="h-10 w-full col-span-full" />}
        {!isLoading && items.length === 0 && !error && (
          <div className="col-span-full flex flex-col items-center justify-center py-20 text-gray-400 w-full">
            <NoPostIcon content={emptyMessage} />
          </div>
        )}
      </div>
      {isFetchingNextPage && <div className={layout}>{placeholders}</div>}
      {error && !isFetchingNextPage && (
        <div className="text-red-500 mt-4 text-center">
          <div role="alert">{error.message} 😢</div>
          <button
            type="button"
            className="w-30 px-4 py-2 bg-red-500 text-white rounded mt-2"
            disabled={isFetching}
            onClick={() => void retry()}
          >
            {isFetching ? "불러오는 중..." : "다시 시도"}
          </button>
        </div>
      )}
    </div>
  );
}
