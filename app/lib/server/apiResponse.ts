import { NextResponse } from "next/server";

const errorCodes = { 400: "INVALID_REQUEST", 401: "UNAUTHORIZED", 403: "FORBIDDEN", 404: "NOT_FOUND", 409: "CONFLICT", 500: "INTERNAL_ERROR", 502: "UPSTREAM_ERROR", 503: "UNAVAILABLE" } as const;
type ErrorStatus = keyof typeof errorCodes;

/** 실패는 HTTP 상태와 사용자용 한국어 메시지를 함께 반환한다. 기존 error/data 필드는 유지한다. */
export function apiFailure(status: ErrorStatus, message: string, extra?: Record<string, unknown>) {
  return NextResponse.json({ ...extra, ok: false, code: errorCodes[status], error: message }, { status });
}

/** 예상하지 못한 내부 오류는 서버에서만 기록하고 사용자에게는 재시도 가능한 안내를 반환한다. */
export function apiServerFailure(message: string, cause: unknown, status: 500 | 502 | 503 = 500) {
  console.error(message, cause);
  return apiFailure(status, `${message} 다시 시도해 주세요.`);
}

/** 성공 응답은 기존 데이터 필드를 유지하며 사용자 작업 완료 시에만 message를 추가한다. */
export function apiSuccess<T extends Record<string, unknown>>(payload: T, message?: string, status = 200) {
  return NextResponse.json({ ...payload, ok: true, ...(message && { message }) }, { status });
}
