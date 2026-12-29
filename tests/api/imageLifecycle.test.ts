/** @jest-environment node */

import { NextRequest } from "next/server";
import { GET as cleanup } from "@/app/api/cleanup/route";
import { POST as createUpload } from "@/app/api/upload/route";
import { POST as updatePost } from "@/app/api/post/[postId]/route";

const mockImage = {
  create: jest.fn(),
  findMany: jest.fn(),
  updateMany: jest.fn(),
  deleteMany: jest.fn(),
};
const mockFindPost = jest.fn();
const mockFindProject = jest.fn();
const mockTransaction = jest.fn();

jest.mock("@/app/lib/db", () => ({
  get db() {
    return {
      image: mockImage,
      post: { findFirst: mockFindPost },
      profile: { findFirst: async () => null },
      collection: { findFirst: async () => null },
      portfolioProjectRecord: { findFirst: mockFindProject },
      $transaction: mockTransaction,
    };
  },
}));
jest.mock("next/cache", () => ({ revalidateTag: jest.fn() }));

const secret = "test-cron-secret";
const imageId = "test-image-id";
const uploadURL = "https://upload.example.test/image";

function response(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status });
}

beforeEach(() => {
  jest.resetAllMocks();
  jest.replaceProperty(process, "env", {
    ...process.env,
    CF_ACCOUNT: "test-account",
    CF_TOKEN: "test-token",
    CRON_SECRET: secret,
    NEXT_PUBLIC_DEMO: undefined,
  });
});

afterEach(() => jest.restoreAllMocks());

function requestCleanup() {
  return cleanup(new NextRequest("http://localhost/api/cleanup", {
    headers: { authorization: `Bearer ${secret}` },
  }));
}

test("24시간이 지난 미연결 이미지만 조회하고 사용 중이거나 도중에 연결된 이미지는 건너뛴다", async () => {
  process.env.NEXT_PUBLIC_DEMO = "false";
  const now = new Date("2026-12-01T12:00:00Z");
  jest.spyOn(Date, "now").mockReturnValue(now.getTime());
  mockImage.findMany.mockResolvedValue([
    { id: "referenced", imageId: "legacy-image" },
    { id: "linked-later", imageId: "saved-during-cleanup" },
    { id: "expired", imageId },
  ]);
  mockFindPost.mockResolvedValueOnce({ id: "existing-post" }).mockResolvedValue(null);
  mockImage.updateMany.mockResolvedValueOnce({ count: 0 }).mockResolvedValueOnce({ count: 1 });
  mockImage.deleteMany.mockResolvedValue({ count: 1 });
  const fetchMock = jest.spyOn(globalThis, "fetch").mockResolvedValue(response({ success: true }));

  expect(await (await requestCleanup()).json()).toEqual({ ok: true, deleted: 1, failed: 0 });
  expect(mockImage.findMany).toHaveBeenCalledWith(expect.objectContaining({
    where: {
      OR: [{ postId: null }, { postId: { isSet: false } }],
      createdAt: { lte: new Date("2026-11-30T12:00:00Z") },
    },
  }));
  expect(mockFindPost).toHaveBeenCalledWith(expect.objectContaining({
    where: { OR: [{ thumbnail: "legacy-image" }, { content: { contains: "legacy-image" } }] },
  }));
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining(`/images/v1/${imageId}`), expect.objectContaining({ method: "DELETE" }));
});

test("비공개를 포함해 포트폴리오 대표·상세·갤러리·동영상에 쓰는 이미지는 삭제하지 않는다", async () => {
  mockImage.findMany.mockResolvedValue([{ id: "shared", imageId }]);
  mockFindProject.mockResolvedValue({ id: "private-project" });
  const fetchMock = jest.spyOn(globalThis, "fetch").mockResolvedValue(response({ success: true }));

  expect(await (await requestCleanup()).json()).toEqual({ ok: true, deleted: 0, failed: 0 });
  const address = { contains: imageId };
  expect(mockFindProject).toHaveBeenCalledWith({
    where: { OR: [
      { poster: address }, { video: address },
      { frames: { some: { OR: [{ src: address }, { galleryPoster: address }] } } },
    ] },
    select: { id: true },
  });
  expect(mockImage.updateMany).not.toHaveBeenCalled();
  expect(fetchMock).not.toHaveBeenCalled();
});

test("정리 대상 확보 중에 포트폴리오에 연결되면 삭제 대기를 해제한다", async () => {
  mockImage.findMany.mockResolvedValue([{ id: "draft", imageId }]);
  mockFindProject.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: "new-project" });
  mockImage.updateMany.mockResolvedValue({ count: 1 });
  const fetchMock = jest.spyOn(globalThis, "fetch").mockResolvedValue(response({ success: true }));

  expect(await (await requestCleanup()).json()).toEqual({ ok: true, deleted: 0, failed: 0 });
  expect(mockImage.updateMany).toHaveBeenLastCalledWith({
    where: expect.objectContaining({ id: "draft", cleanupPending: true }),
    data: { cleanupPending: false },
  });
  expect(mockImage.deleteMany).not.toHaveBeenCalled();
  expect(fetchMock).not.toHaveBeenCalled();
});

test("Cloudflare 삭제가 실패하면 DB 기록을 남기고 다음 실행에서 다시 삭제한다", async () => {
  mockImage.findMany.mockResolvedValue([{ id: "orphan", imageId }]);
  mockFindPost.mockResolvedValue(null);
  mockImage.updateMany.mockResolvedValue({ count: 1 });
  mockImage.deleteMany.mockResolvedValue({ count: 1 });
  jest.spyOn(console, "error").mockImplementation(() => undefined);
  const fetchMock = jest.spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(response({ success: false }, 503))
    .mockResolvedValueOnce(response({ success: false }))
    .mockResolvedValueOnce(response({ success: false }, 404));

  for (const status of [503, 200]) {
    const failed = await requestCleanup();
    expect(failed.status).toBe(502);
    expect(await failed.json()).toEqual({ ok: false, deleted: 0, failed: 1 });
    expect(mockImage.deleteMany).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(status === 503 ? 1 : 2);
  }

  expect(await (await requestCleanup()).json()).toEqual({ ok: true, deleted: 1, failed: 0 });
  expect(mockImage.updateMany).toHaveBeenCalledTimes(3);
  expect(mockImage.deleteMany).toHaveBeenCalledTimes(1);
});

function postUploadRequest() {
  return new NextRequest("http://localhost/api/upload?scope=post", {
    method: "POST",
    body: JSON.stringify({ width: 640, height: 480 }),
  });
}

test("글 이미지의 DB 기록을 생성해야 업로드 URL을 반환한다", async () => {
  jest.spyOn(globalThis, "fetch").mockResolvedValue(response({ success: true, result: { id: imageId, uploadURL } }));
  const image = { id: "db-image-id", imageId, postId: null, width: 640, height: 480 };
  mockImage.create.mockResolvedValue(image);

  expect(await (await createUpload(postUploadRequest())).json()).toEqual({ ok: true, uploadURL, image });
  expect(mockImage.create).toHaveBeenCalledWith({
    data: { imageId, postId: null, width: 640, height: 480 },
  });
});

test("DB 기록 생성이 실패하면 업로드 URL을 반환하지 않고 Cloudflare 초안을 정리한다", async () => {
  const fetchMock = jest.spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(response({ success: true, result: { id: imageId, uploadURL } }))
    .mockResolvedValueOnce(response({ success: true }));
  mockImage.create.mockRejectedValue(new Error("DB unavailable"));

  const result = await createUpload(postUploadRequest());

  expect(await result.json()).toMatchObject({ ok: false });
  expect(fetchMock).toHaveBeenNthCalledWith(2, expect.stringContaining(`/images/v1/${imageId}`), expect.objectContaining({ method: "DELETE" }));
});

test("썸네일을 교체해도 이전 썸네일이 본문에 있으면 글에 계속 연결한다", async () => {
  const postId = "507f1f77bcf86cd799439011";
  const previousThumbnail = "previous-thumbnail";
  const nextThumbnail = "next-thumbnail";
  const tx = {
    image: {
      findMany: jest.fn().mockResolvedValue([
        { imageId: previousThumbnail, cleanupPending: null },
        { imageId: nextThumbnail, cleanupPending: null },
      ]),
      updateMany: jest.fn(),
      update: jest.fn(),
    },
    post: { update: jest.fn().mockResolvedValue({ id: postId, collectionId: null }) },
  };
  mockTransaction.mockImplementation((callback) => callback(tx));
  const request = new NextRequest(`http://localhost/api/post/${postId}`, {
    method: "POST",
    body: JSON.stringify({ images: [{ imageId: previousThumbnail }], thumbnail: nextThumbnail, tag: [] }),
  });

  expect((await updatePost(request, { params: Promise.resolve({ postId }) })).status).toBe(200);
  expect(tx.post.update).toHaveBeenCalledWith(expect.objectContaining({
    data: expect.objectContaining({
      images: { set: [], connect: [{ imageId: previousThumbnail }, { imageId: nextThumbnail }] },
    }),
  }));
  expect(tx.image.updateMany).toHaveBeenCalledWith({
    where: { postId, isThumb: true, imageId: { not: nextThumbnail } },
    data: { isThumb: false },
  });
  expect(tx.image.update).toHaveBeenCalledWith({
    where: { imageId: nextThumbnail },
    data: { isThumb: true },
  });
});
