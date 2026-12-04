import { feedback } from "@/app/lib/feedback";

/** 사용자 작업 요청의 실패는 서버가 전달한 메시지를 사용하고, 네트워크·비정상 응답은 공통 안내로 처리한다. */
export async function requestMutation<T>(url: string, init: RequestInit): Promise<T> {
  let response: Response;
  let result: { ok?: boolean; error?: string };
  try {
    response = await fetch(url, init);
    result = await response.json();
  } catch {
    throw new Error(feedback.unexpected);
  }
  if (response.ok === false || result?.ok !== true) {
    throw new Error(typeof result?.error === "string" && result.error.trim() ? result.error : feedback.unexpected);
  }
  return result as T;
}
