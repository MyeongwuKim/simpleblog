/** @jest-environment node */

import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { CLOUDFLARE_IMAGE_DELIVERY_BASE } from "@/app/hooks/useUtil";
import { GET as list, POST as save, DELETE as remove } from "@/app/api/portfolio/route";
import { POST as upload } from "@/app/api/portfolio/upload/route";
import { getManagedPortfolioProjects, getManagedPortfolioSummaries, getPublicPortfolioPage, getPublicPortfolioProject } from "@/app/portfolio/_lib/projectRepository";
import { PORTFOLIO_CACHE_TAG, PORTFOLIO_PAGE_SIZE } from "@/app/portfolio/_lib/pagination";
import { revalidateTag } from "next/cache";

const mockSession = jest.fn();
const mockFindMany = jest.fn();
const mockFindUnique = jest.fn();
const mockCount = jest.fn();
const mockCreate = jest.fn();
const mockClaimImages = jest.fn();
const mockCreateImage = jest.fn();
const mockUpsert = jest.fn();
const mockUpdate = jest.fn();
const mockDeleteMany = jest.fn();
jest.mock("next-auth", () => ({ getServerSession: () => mockSession() }));
jest.mock("@/app/lib/authOptions", () => ({ authOptions: {} }));
jest.mock("@/app/lib/db", () => ({ db: {
  $transaction: (run: (db: unknown) => unknown) => run({
    image: { updateMany: mockClaimImages },
    portfolioProjectRecord: { create: mockCreate, update: mockUpdate },
  }),
  image: { create: (...args: unknown[]) => mockCreateImage(...args) }, portfolioProjectRecord: {
  findMany: (...args: unknown[]) => mockFindMany(...args), findUnique: (...args: unknown[]) => mockFindUnique(...args), count: (...args: unknown[]) => mockCount(...args), create: (...args: unknown[]) => mockCreate(...args), upsert: (...args: unknown[]) => mockUpsert(...args), update: (...args: unknown[]) => mockUpdate(...args), deleteMany: (...args: unknown[]) => mockDeleteMany(...args),
} } }));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn(), revalidateTag: jest.fn(), unstable_cache: (fn: unknown) => fn }));

const coverId = "a8cdd11c-2baa-4a2e-a4b9-4d1fae0990a9";
const coverUrl = `${CLOUDFLARE_IMAGE_DELIVERY_BASE}/${coverId}/public`;
const project = { name: "새 프로젝트", kind: "web", description: "실제 프로젝트 소개", stack: ["React"], href: "https://example.com", media: { poster: coverUrl, frames: [] }, highlights: [], isPublished: true };
function request(value: unknown) { return new NextRequest("http://localhost/api/portfolio", { method: "POST", body: JSON.stringify(value) }); }
function dbRecord(id: string, published: boolean) { return { id, updatedAt: new Date(0), name: "저장된 프로젝트", kind: "web", description: "설명", stack: [], href: "", poster: "/portfolio/simpleblog/posts.webp", video: null, frames: [], highlights: [], isPublished: published }; }

const originalDemo = process.env.NEXT_PUBLIC_DEMO;
beforeEach(() => {
  jest.clearAllMocks();
  process.env.NEXT_PUBLIC_DEMO = "false";
  mockSession.mockResolvedValue({ user: { name: "author" } });
  mockCount.mockResolvedValue(0);
  mockClaimImages.mockImplementation(({where}) => ({count:where.imageId.in.length}));
});
afterEach(() => {
  if (originalDemo === undefined) delete process.env.NEXT_PUBLIC_DEMO;
  else process.env.NEXT_PUBLIC_DEMO = originalDemo;
});

test("비로그인 등록 및 미디어 업로드를 거부한다", async () => {
  mockSession.mockResolvedValue(null);
  expect((await save(request({ project }))).status).toBe(401);
  expect((await upload(new NextRequest("http://localhost/api/portfolio/upload", { method: "POST" }))).status).toBe(401);
  expect(mockCreate).not.toHaveBeenCalled();
});

test("프로젝트를 등록하고 실행 가능한 링크를 거부한다", async () => {
  mockCreate.mockImplementation(({ data }) => Promise.resolve(data));
  const result = await save(request({ project }));
  expect(result.status).toBe(201);
  expect((await result.json()).data).toMatchObject({ name: project.name, isPublished: true, isCompleted: true });
  expect(mockCreate).toHaveBeenCalledTimes(1);
  expect(revalidateTag).toHaveBeenCalledWith(PORTFOLIO_CACHE_TAG);
  expect((await save(request({ project: { ...project, href: "javascript:alert(1)" } }))).status).toBe(400);
  expect(mockCreate).toHaveBeenCalledTimes(1);
});

test("진행 상태는 공개 여부와 별개로 저장하며 잘못된 값은 거부한다", async () => {
  mockCreate.mockImplementationOnce(({ data }) => Promise.resolve(data));
  const result = await save(request({ project: { ...project, isCompleted: false } }));
  expect((await result.json()).data).toMatchObject({ isPublished: true, isCompleted: false });
  expect((await save(request({ project: { ...project, isCompleted: "false" } }))).status).toBe(400);
  expect(mockCreate).toHaveBeenCalledTimes(1);
});

test("진행 중인 프로젝트는 이전 편집기로 수정해도 상태가 유지되며 완료로 변경할 수 있다", async () => {
  const id = "ab5f978c-65d4-48ed-a99c-707d54082afe";
  const existing = { ...dbRecord(id, true), isCompleted: false, startMonth: "2025-01", endMonth: null };
  mockFindUnique.mockResolvedValue(existing);
  mockUpdate.mockImplementation(({ data }) => Promise.resolve({ ...existing, ...data }));
  const unchanged = await save(request({ id, project }));
  expect((await unchanged.json()).data.isCompleted).toBe(false);
  const completed = await save(request({ id, project: { ...project, isCompleted: true } }));
  expect((await completed.json()).data).toMatchObject({ isCompleted: true, startMonth: null, endMonth: null });
});

test.each([
  { isCompleted: true, startMonth: "2025-01", endMonth: "2025-01" },
  { isCompleted: true, startMonth: "2025-12", endMonth: "2026-03" },
  { isCompleted: false, startMonth: "2025-12", endMonth: null },
  { isCompleted: false, startMonth: null, endMonth: null },
])("상태에 맞는 기간을 등록하고 공개 목록과 상세에서 반환한다 %j", async (period) => {
  mockCreate.mockImplementationOnce(({ data }) => Promise.resolve(data));
  const result = await save(request({ project: { ...project, ...period } }));
  expect((await result.json()).data).toMatchObject(period);
  const record = { ...dbRecord("visible", true), ...period };
  mockFindMany.mockResolvedValueOnce([record]);
  mockFindUnique.mockResolvedValueOnce(record);
  expect((await getPublicPortfolioPage()).data[0]).toMatchObject(period);
  expect(await getPublicPortfolioProject("visible")).toMatchObject(period);
});

test.each([
  { startMonth: "2025-01", endMonth: "2025-02" },
  { isCompleted: true, startMonth: null, endMonth: "2025-01" },
  { isCompleted: true, startMonth: "2025-01", endMonth: null },
  { isCompleted: true, startMonth: "2026-01", endMonth: "2025-12" },
  { isCompleted: false, startMonth: "2025-01", endMonth: "2025-02" },
  { isCompleted: false, startMonth: "2025-13" },
  { isCompleted: false, startMonth: "2025-1" },
  { isCompleted: false, startMonth: "0000-01" },
  { isCompleted: false, startMonth: 202501 },
])("잘못된 프로젝트 기간은 저장하지 않는다 %j", async (period) => {
  expect((await save(request({ project: { ...project, ...period } }))).status).toBe(400);
  expect(mockCreate).not.toHaveBeenCalled();
});

test("이전 편집기는 상태에 맞는 기간을 보존하고 새 편집기는 기간을 삭제할 수 있다", async () => {
  const id = "ab5f978c-65d4-48ed-a99c-707d54082afe";
  const period = { startMonth: "2025-01", endMonth: "2025-05" };
  const existing = { ...dbRecord(id, true), isCompleted: true, ...period };
  mockFindUnique.mockResolvedValue(existing);
  mockUpdate.mockImplementation(({ data }) => Promise.resolve({ ...existing, ...data }));
  const unchanged = await save(request({ id, project: { ...project, isCompleted: true } }));
  expect((await unchanged.json()).data).toMatchObject(period);
  const ongoing = await save(request({ id, project: { ...project, isCompleted: false } }));
  expect((await ongoing.json()).data).toMatchObject({ startMonth: period.startMonth, endMonth: null });
  const cleared = await save(request({ id, project: { ...project, isCompleted: true, startMonth: null, endMonth: null } }));
  expect((await cleared.json()).data).toMatchObject({ startMonth: null, endMonth: null });
});

test("운영 신규 프로젝트는 Cloudflare에 업로드된 대표·상세 이미지만 저장한다", async () => {
  mockCreate.mockImplementation(({ data }) => Promise.resolve(data));
  const outside = "https://example.com/cover.webp";
  expect((await save(request({ project: { ...project, media: { ...project.media, poster: outside } } }))).status).toBe(400);
  expect((await save(request({ project: { ...project, media: { ...project.media, frames: [{ label: "외부", src: outside }] } } }))).status).toBe(400);
  const frames = [{ label: "상세 화면", src: `${CLOUDFLARE_IMAGE_DELIVERY_BASE}/b8cdd11c-2baa-4a2e-a4b9-4d1fae0990a9/public` }];
  const result = await save(request({ project: { ...project, media: { ...project.media, frames } } }));
  expect(result.status).toBe(201);
  expect(mockCreate).toHaveBeenCalledTimes(1);
  expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ poster: coverUrl, frames }) }));
});

test("이전에 저장된 이미지 주소는 수정 시 그대로 유지하고 외부 주소를 새로 추가하지 않는다", async () => {
  const id = "ab5f978c-65d4-48ed-a99c-707d54082afe";
  const media = { poster: "https://example.com/old.webp", frames: [] };
  mockFindUnique.mockResolvedValue({ ...dbRecord(id, true), poster: media.poster });
  mockUpdate.mockImplementation(({ data }) => Promise.resolve({ id, ...data }));
  expect((await save(request({ id, project: { ...project, media } }))).status).toBe(200);
  expect((await save(request({ id, project: { ...project, media: { ...media, poster: "https://example.com/new.webp" } } }))).status).toBe(400);
  expect(mockUpdate).toHaveBeenCalledTimes(1);
});

describe("운영 포트폴리오 업로드", () => {
  const fetchMock = jest.fn();
  function sendFile(data: Buffer = Buffer.from([137,80,78,71,13,10,26,10,0])) {
    const form = new FormData();
    form.set("file", new File([new Uint8Array(data)], "cover.png", { type: "image/png" }));
    return upload(new NextRequest("http://localhost/api/portfolio/upload", { method: "POST", body: form }));
  }
  beforeEach(() => {
    jest.replaceProperty(process, "env", { ...process.env, CF_ACCOUNT: "test-account", CF_TOKEN: "test-token" });
    fetchMock.mockReset();
    jest.spyOn(global, "fetch").mockImplementation(fetchMock);
  });
  afterEach(() => { jest.restoreAllMocks(); });

  test("Cloudflare 업로드 후 정리 대상에 기록하고 배달 주소를 반환한다", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ success: true, result: { id: coverId } }));
    const response = await sendFile();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, url: coverUrl });
    expect(fetchMock).toHaveBeenCalledWith("https://api.cloudflare.com/client/v4/accounts/test-account/images/v1", expect.objectContaining({ method: "POST", body: expect.any(FormData) }));
    expect(mockCreateImage).toHaveBeenCalledWith({ data: { imageId: coverId, postId: null } });
  });

  test("정리 대상 기록에 실패하면 방금 올린 파일을 삭제하고 주소를 반환하지 않는다", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockResolvedValueOnce(Response.json({ success: true, result: { id: coverId } }))
      .mockResolvedValueOnce(Response.json({ success: true }));
    mockCreateImage.mockRejectedValueOnce(new Error("DB error"));
    const response = await sendFile();
    expect(response.status).toBe(502);
    expect(await response.json()).not.toHaveProperty("url");
    expect(fetchMock).toHaveBeenLastCalledWith(`https://api.cloudflare.com/client/v4/accounts/test-account/images/v1/${coverId}`, expect.objectContaining({ method: "DELETE" }));
  });

  test("잘못된 Cloudflare 응답의 ID를 저장하거나 삭제 요청에 쓰지 않는다", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockResolvedValueOnce(Response.json({ success: true, result: { id: "../invalid" } }));
    expect((await sendFile()).status).toBe(502);
    expect(mockCreateImage).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("이미 기록된 ID가 반환되면 기존 파일을 삭제하지 않는다", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockResolvedValueOnce(Response.json({ success: true, result: { id: coverId } }));
    mockCreateImage.mockRejectedValueOnce(Object.assign(new Error("duplicate"), { code: "P2002" }));
    expect((await sendFile()).status).toBe(502);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("MIME 불일치, 빈 파일, 4MB 초과 파일을 전송 전에 거부한다", async () => {
    for (const invalid of [Buffer.from([255,216,255]), Buffer.alloc(0), Buffer.alloc(4 * 1024 * 1024 + 1)]) {
      expect((await sendFile(invalid)).status).toBe(400);
    }
    expect(fetchMock).not.toHaveBeenCalled();
    expect(mockCreateImage).not.toHaveBeenCalled();
  });
});

test("존재하지 않는 프로젝트 수정은 새 레코드로 생성하지 않는다", async () => {
  mockFindUnique.mockResolvedValue(null);
  expect((await save(request({ id: "ab5f978c-65d4-48ed-a99c-707d54082afe", project }))).status).toBe(404);
  expect(mockUpsert).not.toHaveBeenCalled();
});

test("운영 DB가 비어 있으면 공개 및 관리 목록에 예시를 표시하지 않는다", async () => {
  mockFindMany.mockResolvedValue([]);
  expect(await getManagedPortfolioProjects()).toEqual([]);
  expect((await getPublicPortfolioPage()).data).toEqual([]);
  mockFindUnique.mockResolvedValue(null);
  expect((await save(request({ id: "simpleblog", project }))).status).toBe(404);
  expect(mockUpsert).not.toHaveBeenCalled();
});

test("관리 목록에서는 편집 데이터 대신 카드에 필요한 필드만 읽는다", async () => {
  const summary = { id: "project", name: "저장된 프로젝트", description: "설명", poster: "/portfolio/simpleblog/posts.webp", startMonth: "2025-10", endMonth: null, isCompleted: false, isPublished: false };
  mockFindMany.mockResolvedValue([summary]);
  expect(await getManagedPortfolioSummaries()).toEqual([summary]);
  expect(mockFindMany).toHaveBeenCalledWith({ orderBy: { createdAt: "desc" }, select: { id: true, name: true, description: true, poster: true, startMonth: true, endMonth: true, isCompleted: true, isPublished: true } });
});

test("운영에서는 실제 저장된 프로젝트의 공개 상태만 반영한다", async () => {
  const records = [dbRecord("published-project", true), dbRecord("hidden-project", false)];
  mockFindMany.mockImplementation(({ where }) => Promise.resolve(where?.isPublished ? records.filter((project) => project.isPublished) : records));
  mockCount.mockResolvedValue(1);
  expect((await getManagedPortfolioProjects()).map(({ id }) => id)).toEqual(["published-project", "hidden-project"]);
  expect((await getPublicPortfolioPage()).data.map(({ id }) => id)).toEqual(["published-project"]);
  expect(mockFindMany).toHaveBeenLastCalledWith(expect.objectContaining({ where: { isPublished: true }, take: PORTFOLIO_PAGE_SIZE + 1 }));
});

test("데모에서는 예시를 표시하며 기존 정적 프로젝트 수정과 비공개 상태를 반영한다", async () => {
  process.env.NEXT_PUBLIC_DEMO = "true";
  mockFindMany.mockResolvedValue([]);
  expect((await getPublicPortfolioPage()).data.map(({ id }) => id)).toEqual(["simpleblog"]);
  mockUpsert.mockImplementation(({ create }) => Promise.resolve(create));
  expect((await save(request({ id: "simpleblog", project: { ...project, isPublished: false } }))).status).toBe(200);
  mockFindMany.mockResolvedValue([dbRecord("simpleblog", false), dbRecord("published-project", true), dbRecord("hidden-project", false)]);
  expect((await getManagedPortfolioProjects()).map(({ id }) => id)).toEqual(["simpleblog", "published-project", "hidden-project"]);
  expect((await getPublicPortfolioPage()).data.map(({ id }) => id)).toEqual(["published-project"]);
});

test("공개 API는 여섯 건씩 조회하고 다음 페이지는 마지막 커서 뒤부터 읽는다", async () => {
  const records = Array.from({ length: 10 }, (_, i) => dbRecord(`00000000-0000-0000-0000-${String(i).padStart(12, "0")}`, true));
  mockCount.mockResolvedValue(records.length);
  mockFindMany.mockResolvedValueOnce(records.slice(0, 7)).mockResolvedValueOnce(records.slice(6));
  const first = await (await list(new NextRequest("http://localhost/api/portfolio"))).json();
  expect(first).toMatchObject({ ok: true, total: 10, nextCursor: records[5].id });
  expect(first.data).toHaveLength(6);
  const second = await (await list(new NextRequest(`http://localhost/api/portfolio?cursor=${first.nextCursor}`))).json();
  expect(second).toMatchObject({ ok: true, total: 10, nextCursor: null });
  expect(second.data.map(({ id }: { id: string }) => id)).toEqual(records.slice(6).map(({ id }) => id));
  expect(mockFindMany).toHaveBeenLastCalledWith(expect.objectContaining({ cursor: { id: records[5].id }, skip: 1, take: 7, where: { isPublished: true } }));
  expect((await list(new NextRequest("http://localhost/api/portfolio?cursor=bad"))).status).toBe(400);
});

test("첫 페이지 밖의 상세 주소는 공개된 한 건만 조회한다", async () => {
  mockFindUnique.mockResolvedValueOnce(dbRecord("hidden", false)).mockResolvedValueOnce(dbRecord("visible", true));
  expect(await getPublicPortfolioProject("hidden")).toBeNull();
  expect(await getPublicPortfolioProject("visible")).toMatchObject({ id: "visible", isCompleted: true });
});

test("데모에서 실제 이미지 파일을 반환하고 SVG 파일은 거부한다", async () => {
  const old = process.env.NEXT_PUBLIC_DEMO; process.env.NEXT_PUBLIC_DEMO = "true";
  try {
    const form = new FormData(); form.set("file", new File([Buffer.from([137,80,78,71,13,10,26,10,0])], "cover.png", { type: "image/png" }));
    const result = await upload(new NextRequest("http://localhost/api/portfolio/upload", { method: "POST", body: form }));
    expect(result.status).toBe(200);
    expect((await result.json()).url).toMatch(/^data:image\/png;base64,/);
    expect(mockCreateImage).not.toHaveBeenCalled();
    const bad = new FormData(); bad.set("file", new File(["<svg />"], "bad.svg", { type: "image/svg+xml" }));
    expect((await upload(new NextRequest("http://localhost/api/portfolio/upload", { method: "POST", body: bad }))).status).toBe(400);
  } finally { if (old === undefined) delete process.env.NEXT_PUBLIC_DEMO; else process.env.NEXT_PUBLIC_DEMO = old; }
});

test("등록 시 기능과 문제 해결을 구분해 저장하고 이전 항목을 기능으로 처리한다", async () => {
  mockCreate.mockImplementation(({ data }) => Promise.resolve(data));
  const problem = { type: "problem", title: "지연", description: "문제 배경", solution: "원인 및 해결", result: "검증 결과" };
  const legacy = { title: "기존 기능", description: "기능 설명" };
  const result = await save(request({ project: { ...project, highlights: [legacy, problem] } }));
  expect(result.status).toBe(201);
  const highlights = [{ ...legacy, type: "feature" }, problem];
  expect((await result.json()).data.highlights).toEqual(highlights);
  expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ highlights }) }));
  expect((await save(request({ project: { ...project, highlights: [{ ...problem, solution: "" }] } }))).status).toBe(400);
  expect((await save(request({ project: { ...project, highlights: [{ ...legacy, type: "invalid" }] } }))).status).toBe(400);
  mockFindUnique.mockResolvedValue({ ...dbRecord("legacy", true), highlights: [legacy] });
  expect((await getPublicPortfolioProject("legacy"))?.highlights).toEqual([{ ...legacy, type: "feature" }]);
});

test("삭제는 인증된 작성자의 유효한 단일 ID 요청만 처리하고 캐시를 갱신한다", async () => {
  const id = "ab5f978c-65d4-48ed-a99c-707d54082afe";
  const req = (value: string) => new NextRequest(`http://localhost/api/portfolio?id=${value}`, { method: "DELETE" });
  mockSession.mockResolvedValueOnce(null);
  expect((await remove(req(id))).status).toBe(401);
  expect((await remove(req("bad"))).status).toBe(400);
  expect(mockDeleteMany).not.toHaveBeenCalled();
  mockDeleteMany.mockResolvedValueOnce({ count: 0 }).mockResolvedValueOnce({ count: 1 });
  expect((await remove(req(id))).status).toBe(404);
  expect((await remove(req(id))).status).toBe(200);
  expect(mockDeleteMany).toHaveBeenLastCalledWith({ where: { id } });
  expect(revalidateTag).toHaveBeenCalledWith(PORTFOLIO_CACHE_TAG);
  process.env.NEXT_PUBLIC_DEMO = "true";
  expect((await remove(req("simpleblog"))).status).toBe(400);
  expect(mockDeleteMany).toHaveBeenCalledTimes(2);
});

test("수정 조회 이후 삭제된 프로젝트는 다시 생성하지 않고 404를 반환한다", async () => {
  const id = "ab5f978c-65d4-48ed-a99c-707d54082afe";
  mockFindUnique.mockResolvedValueOnce({ ...dbRecord(id, true), poster: coverUrl });
  mockUpdate.mockRejectedValueOnce(new Prisma.PrismaClientKnownRequestError("Record not found", { code: "P2025", clientVersion: "6.19.1" }));
  expect((await save(request({ id, project }))).status).toBe(404);
  expect(mockCreate).not.toHaveBeenCalled();
  expect(mockUpsert).not.toHaveBeenCalled();
});

test("정리 중이거나 만료된 업로드는 새로 연결할 수 없다", async () => {
  mockClaimImages.mockResolvedValueOnce({ count: 0 });
  expect((await save(request({ project }))).status).toBe(400);
  expect(mockCreate).not.toHaveBeenCalled();
});

test("관리자 폼을 연 뒤 MCP에서 이미지가 바뀌면 이전 폼으로 덮어쓸 수 없다", async () => {
  const id = "ab5f978c-65d4-48ed-a99c-707d54082afe";
  mockFindUnique.mockResolvedValueOnce({ ...dbRecord(id, true), updatedAt: new Date(1000) });
  expect((await save(request({ id, expectedUpdatedAt: new Date(0).toISOString(), project }))).status).toBe(409);
  expect(mockUpdate).not.toHaveBeenCalled();
});
