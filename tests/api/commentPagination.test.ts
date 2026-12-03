/** @jest-environment node */
import { NextRequest } from "next/server";
import { GET } from "@/app/api/comments/route";
import { getCommentsPage } from "@/app/lib/server/commentList";

const mockComments = jest.fn();
jest.mock("@/app/lib/db", () => ({ db: { comment: { findMany: (...args: unknown[]) => mockComments(...args) } } }));

const record = (index: number) => ({ id: `comment-${index}`, name: "visitor", content: "hello", isMe: false, createdAt: new Date("2026-12-01T00:00:00.000Z") });

beforeEach(() => jest.clearAllMocks());

test("서버와 목록 API가 같은 첫 묶음과 문자열 날짜를 반환한다", async () => {
  mockComments.mockResolvedValue(Array.from({ length: 13 }, (_, index) => record(index)));
  const first = await getCommentsPage();
  const response = await GET(new NextRequest("http://localhost/api/comments"));
  expect(await response.json()).toEqual(first);
  expect(first.data).toHaveLength(12);
  expect(first.data[0].createdAt).toBe("2026-12-01T00:00:00.000Z");
  expect(first.nextCursor).toBe("comment-11");
});

test("다음 페이지가 없으면 추가 빈 페이지 요청 없이 완료한다", async () => {
  mockComments.mockResolvedValue(Array.from({ length: 12 }, (_, index) => record(index + 12)));
  const response = await GET(new NextRequest("http://localhost/api/comments?cursor=comment-11"));
  const result = await response.json();
  expect(result.data).toHaveLength(12);
  expect(result.nextCursor).toBeNull();
  expect(mockComments).toHaveBeenCalledWith(expect.objectContaining({ take: 13, cursor: { id: "comment-11" }, skip: 1 }));
});
