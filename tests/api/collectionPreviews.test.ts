/** @jest-environment node */
import { NextRequest } from "next/server";
import { GET } from "@/app/api/collections/route";

const mockCollections = jest.fn();
const mockPosts = jest.fn();
jest.mock("@/app/lib/db", () => ({ db: {
  collection: { findMany: (...args: unknown[]) => mockCollections(...args) },
  post: { findMany: (...args: unknown[]) => mockPosts(...args) },
} }));

beforeEach(() => jest.clearAllMocks());

test("컬렉션 순서대로 최대 세 개의 공개 글 미리보기를 한 번에 조회한다", async () => {
  mockCollections.mockResolvedValue([
    { id: "a", updatedAt: new Date("2026-12-01T00:00:00.000Z"), title: "개발 기록", slug: "dev", thumbnail: null, _count: { posts: 4 }, items: [
      { postId: "fourth", order: 3 }, { postId: "second", order: 1 },
      { postId: "first", order: 0 }, { postId: "draft", order: 2 },
    ] },
    { id: "b", updatedAt: new Date("2026-12-01T00:00:00.000Z"), title: "빈 컬렉션", slug: "empty", thumbnail: null, _count: { posts: 0 }, items: [] },
  ]);
  mockPosts.mockResolvedValue([
    { id: "second", title: "두 번째", slug: "second", thumbnail: null, images: [{ imageId: "fallback" }] },
    { id: "first", title: "첫 번째", slug: "first", thumbnail: "cover", images: [] },
  ]);
  const response = await GET(new NextRequest("http://localhost/api/collections"));
  const result = await response.json();
  expect(mockPosts).toHaveBeenCalledTimes(1);
  expect(mockPosts).toHaveBeenCalledWith(expect.objectContaining({ where: { id: { in: ["first", "second", "draft"] }, isTemp: false } }));
  expect(result.data[0].previewPosts).toEqual([
    { id: "first", title: "첫 번째", slug: "first", thumbnail: "cover" },
    { id: "second", title: "두 번째", slug: "second", thumbnail: "fallback" },
  ]);
  expect(result.data[0]).not.toHaveProperty("items");
  expect(result.data[0].updatedAt).toBe("2026-12-01T00:00:00.000Z");
  expect(result.data[1].previewPosts).toEqual([]);
});

test("글쓰기 선택 목록 조회에는 미리보기 조회가 추가되지 않는다", async () => {
  mockCollections.mockResolvedValue([{ id: "a", slug: "dev" }]);
  const response = await GET(new NextRequest("http://localhost/api/collections?mode=all"));
  expect(await response.json()).toEqual({ ok: true, data: [{ id: "a", slug: "dev" }] });
  expect(mockPosts).not.toHaveBeenCalled();
});
