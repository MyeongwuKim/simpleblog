import { cache } from "react";
import { QueryCache, QueryClient } from "@tanstack/query-core";

function createQueryClient() {
  return new QueryClient({
      queryCache: new QueryCache({ onError: (error) => console.error("쿼리 에러 발생:", (error as Error).message) }),
      // mutationCache,
      defaultOptions: {
        queries: {
          //캐싱된 데이터를 60초 동안만 사용(유통기한)
          staleTime: 60 * 1000,
          gcTime: 15 * 60 * 1000, // 15분
          retry: 3,
          retryDelay: (attemptIndex) =>
            Math.min(1000 * 2 ** attemptIndex, 5000),
          //throwOnError: true,
        },
      },
    });
}

const getServerQueryClient = cache(createQueryClient);
let browserQueryClient: QueryClient | undefined;

/** 서버는 요청마다 캐시를 분리하고 브라우저는 탭 이동과 재렌더링 중 같은 QueryClient를 재사용한다. */
export default function getQueryClient() {
  if (typeof window === "undefined") return getServerQueryClient();
  return browserQueryClient ??= createQueryClient();
}
