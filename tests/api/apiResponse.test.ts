/** @jest-environment node */
import { apiFailure, apiServerFailure, apiSuccess } from "@/app/lib/server/apiResponse";
import { requestMutation } from "@/app/lib/fetchers/mutation";
import { feedback } from "@/app/lib/feedback";

test("성공 응답에는 기존 데이터와 완료 문구를, 실패 응답에는 상태와 코드를 반환한다", async () => {
  const success = apiSuccess({ data: { id: "1" } }, feedback.portfolioCreated, 201);
  expect(success.status).toBe(201);
  expect(await success.json()).toEqual({ ok: true, data: { id: "1" }, message: feedback.portfolioCreated });
  const failure = apiFailure(409, "중복된 이름입니다.", { data: null });
  expect(failure.status).toBe(409);
  expect(await failure.json()).toEqual({ ok: false, code: "CONFLICT", error: "중복된 이름입니다.", data: null });
});

test("서버 상세 오류는 로그에만 남긴다", async () => {
  const log = jest.spyOn(console, "error").mockImplementation(() => {});
  try {
    const result = apiServerFailure("저장하지 못했습니다.", new Error("internal detail"));
    expect(await result.json()).toEqual({ ok: false, code: "INTERNAL_ERROR", error: "저장하지 못했습니다. 다시 시도해 주세요." });
    expect(log).toHaveBeenCalled();
  } finally { log.mockRestore(); }
});

test("사용자 요청은 서버 오류 문구를 보존하고 비정상 응답에는 공통 문구를 사용한다", async () => {
  const mock = jest.spyOn(global, "fetch");
  try {
    mock.mockResolvedValueOnce(new Response(JSON.stringify({ ok: false, error: "중복된 이름입니다." }), { status: 409 }));
    await expect(requestMutation("/api/test", { method: "POST" })).rejects.toThrow("중복된 이름입니다.");
    mock.mockResolvedValueOnce(new Response("invalid html", { status: 500 }));
    await expect(requestMutation("/api/test", { method: "POST" })).rejects.toThrow(feedback.unexpected);
    mock.mockRejectedValueOnce(new Error("NetworkError"));
    await expect(requestMutation("/api/test", { method: "POST" })).rejects.toThrow(feedback.unexpected);
  } finally { mock.mockRestore(); }
});
