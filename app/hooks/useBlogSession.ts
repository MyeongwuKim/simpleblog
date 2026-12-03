"use client";

import { useQuery } from "@tanstack/react-query";

/** 공개 화면의 작성자 메뉴 표시 여부만 확인한다. 헤더와 포트폴리오가 동일한 브라우저 캐시를 공유하며 실제 저장 권한은 서버에서 검증한다. */
export default function useBlogSession() {
  const query = useQuery({ queryKey: ["blog-session"], staleTime: 60_000, retry: false,
    queryFn: async ({ signal }) => {
      try {
        const response = await fetch("/api/auth/session", { signal, cache: "no-store" });
        return response.ok && Boolean((await response.json())?.user);
      } catch { return false; }
    },
  });
  return { isLoggedIn: query.data === true, isAuthChecking: query.isPending };
}
