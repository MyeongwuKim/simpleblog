/** @jest-environment node */

import { revalidateTag } from "next/cache";
import { NextRequest } from "next/server";
import { POST as updatePost } from "@/app/api/post/[postId]/route";
import { POST as createPost } from "@/app/api/post/route";

const mockTransaction = jest.fn();
const mockFindPost = jest.fn();

jest.mock("@/app/lib/db", () => ({
  db: {
    $transaction: (...args: unknown[]) => mockTransaction(...args),
    post: { findUnique: (...args: unknown[]) => mockFindPost(...args) },
  },
}));
jest.mock("next/cache", () => ({ revalidateTag: jest.fn() }));
jest.mock("@/app/lib/server/postList", () => ({}));

const postId = "507f1f77bcf86cd799439011";
const previousId = "507f1f77bcf86cd799439012";
const destinationId = "507f1f77bcf86cd799439013";
const postInput = { title: "글", content: "본문", slug: "post", isTemp: false, tag: [], images: [] };

function saveRequest(path: string, collectionId: string | null) {
  return new NextRequest(`http://localhost${path}`, {
    method: "POST",
    body: JSON.stringify({
      ...postInput,
      collection: collectionId ? { id: collectionId, slug: "collection" } : null,
    }),
  });
}

function useTransaction(previousCollectionId: string | null) {
  const originalPost = { ...postInput, id: postId, collectionId: previousCollectionId };
  const tx = {
    post: {
      create: jest.fn().mockResolvedValue(originalPost),
      update: jest.fn(({ data }) => Promise.resolve({ ...originalPost, ...data })),
      findUnique: jest.fn().mockResolvedValue({ collectionId: previousCollectionId, thumbnail: null }),
    },
    collection: {
      findUnique: jest.fn(({ where }) => {
        if (where.slug) return Promise.resolve({ id: destinationId });
        const items = where.id === previousCollectionId ? [{ postId, order: 0 }] : [];
        return Promise.resolve({ items });
      }),
      update: jest.fn(),
    },
    image: { updateMany: jest.fn() },
  };
  mockTransaction.mockImplementation((callback) => callback(tx));
  return tx;
}

beforeEach(() => jest.clearAllMocks());

test.each([destinationId, null])("글 수정 결과에 이전 컬렉션과 최종 컬렉션(%s)을 반환한다", async (nextId) => {
  const tx = useTransaction(previousId);
  const response = await updatePost(saveRequest(`/api/post/${postId}`, nextId), {
    params: Promise.resolve({ postId }),
  });

  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    ok: true,
    data: { post: { collectionId: nextId }, previousCollectionId: previousId },
  });
  expect(tx.collection.update).toHaveBeenCalledWith(expect.objectContaining({
    where: { id: previousId },
    data: expect.objectContaining({ items: { set: [] } }),
  }));
  expect(revalidateTag).toHaveBeenCalledWith(`collections:${previousId}`);
  if (nextId) {
    expect(tx.collection.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: nextId },
      data: expect.objectContaining({
        items: { set: [expect.objectContaining({ postId, order: 0 })] },
      }),
    }));
    expect(revalidateTag).toHaveBeenCalledWith(`collections:${nextId}`);
  }
});

test("새 글을 발행하면 연결이 반영된 글을 반환한다", async () => {
  useTransaction(null);
  mockFindPost.mockResolvedValue(null);
  const response = await createPost(saveRequest("/api/post", destinationId));

  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    ok: true,
    data: { post: { collectionId: destinationId } },
  });
  expect(revalidateTag).toHaveBeenCalledWith(`collections:${destinationId}`);
});

test("잘못된 게시글 요청 본문은 저장을 시도하지 않고 공통 입력 오류를 반환한다", async () => {
  const malformed = (path: string) => new NextRequest(`http://localhost${path}`, { method: "POST", body: "{" });
  for (const response of [
    await createPost(malformed("/api/post")),
    await updatePost(malformed(`/api/post/${postId}`), { params: Promise.resolve({ postId }) }),
  ]) {
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ ok: false, code: "INVALID_REQUEST", error: "요청 형식이 올바르지 않습니다." });
  }
  expect(mockTransaction).not.toHaveBeenCalled();
});
