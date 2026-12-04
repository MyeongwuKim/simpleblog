/** 조회 성공 응답의 공통 구조. 각 fetcher가 data의 실제 필드를 지정한다. */
export type FetchSuccess<T> = { ok: true; data: T; message?: string };

/** 일부 조회 실패 응답은 오류 메시지나 data 필드를 생략한다. */
export type FetchFailure = { ok: false; error?: string; code?: string; data?: null };

/** 목록 API는 마지막 페이지에서 nextCursor를 null로 반환한다. */
export type FetchPage<T> = FetchSuccess<T[]> & { nextCursor: string | null };
