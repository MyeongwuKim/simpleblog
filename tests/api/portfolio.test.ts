/** @jest-environment node */

import { NextRequest } from "next/server";
import { POST as save } from "@/app/api/portfolio/route";
import { POST as upload } from "@/app/api/portfolio/upload/route";
import { getManagedPortfolioProjects, getPublicPortfolioProjects } from "@/app/portfolio/_lib/projectRepository";

const mockSession = jest.fn();
const mockFindMany = jest.fn();
const mockFindUnique = jest.fn();
const mockCreate = jest.fn();
const mockUpsert = jest.fn();
jest.mock("next-auth", () => ({ getServerSession: () => mockSession() }));
jest.mock("@/app/lib/authOptions", () => ({ authOptions: {} }));
jest.mock("@/app/lib/db", () => ({ db: { portfolioProjectRecord: {
  findMany: (...args: unknown[]) => mockFindMany(...args), findUnique: (...args: unknown[]) => mockFindUnique(...args), create: (...args: unknown[]) => mockCreate(...args), upsert: (...args: unknown[]) => mockUpsert(...args),
} } }));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));

const project = { name: "새 프로젝트", kind: "web", description: "실제 프로젝트 소개", stack: ["React"], href: "https://example.com", media: { poster: "https://example.com/cover.webp", frames: [] }, highlights: [], isPublished: true };
function request(value: unknown) { return new NextRequest("http://localhost/api/portfolio", { method: "POST", body: JSON.stringify(value) }); }
function dbRecord(id: string, published: boolean) { return { id, name: "저장된 프로젝트", kind: "web", description: "설명", stack: [], href: "", poster: "/portfolio/simpleblog/posts.webp", video: null, frames: [], highlights: [], isPublished: published }; }

const originalDemo = process.env.NEXT_PUBLIC_DEMO;
beforeEach(() => {
  jest.clearAllMocks();
  process.env.NEXT_PUBLIC_DEMO = "false";
  mockSession.mockResolvedValue({ user: { name: "author" } });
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
  expect((await result.json()).data).toMatchObject({ name: project.name, isPublished: true });
  expect(mockCreate).toHaveBeenCalledTimes(1);
  expect((await save(request({ project: { ...project, href: "javascript:alert(1)" } }))).status).toBe(400);
  expect(mockCreate).toHaveBeenCalledTimes(1);
});

test("존재하지 않는 프로젝트 수정은 새 레코드로 생성하지 않는다", async () => {
  mockFindUnique.mockResolvedValue(null);
  expect((await save(request({ id: "ab5f978c-65d4-48ed-a99c-707d54082afe", project }))).status).toBe(404);
  expect(mockUpsert).not.toHaveBeenCalled();
});

test("운영 DB가 비어 있으면 공개 및 관리 목록에 예시를 표시하지 않는다", async () => {
  mockFindMany.mockResolvedValue([]);
  expect(await getManagedPortfolioProjects()).toEqual([]);
  expect(await getPublicPortfolioProjects()).toEqual([]);
  mockFindUnique.mockResolvedValue(null);
  expect((await save(request({ id: "simpleblog", project }))).status).toBe(404);
  expect(mockUpsert).not.toHaveBeenCalled();
});

test("운영에서는 실제 저장된 프로젝트의 공개 상태만 반영한다", async () => {
  mockFindMany.mockResolvedValue([dbRecord("published-project", true), dbRecord("hidden-project", false)]);
  expect((await getManagedPortfolioProjects()).map(({ id }) => id)).toEqual(["published-project", "hidden-project"]);
  expect((await getPublicPortfolioProjects()).map(({ id }) => id)).toEqual(["published-project"]);
});

test("데모에서는 예시를 표시하며 기존 정적 프로젝트 수정과 비공개 상태를 반영한다", async () => {
  process.env.NEXT_PUBLIC_DEMO = "true";
  mockFindMany.mockResolvedValue([]);
  expect((await getPublicPortfolioProjects()).map(({ id }) => id)).toEqual(["simpleblog"]);
  mockUpsert.mockImplementation(({ create }) => Promise.resolve(create));
  expect((await save(request({ id: "simpleblog", project: { ...project, isPublished: false } }))).status).toBe(200);
  mockFindMany.mockResolvedValue([dbRecord("simpleblog", false), dbRecord("published-project", true), dbRecord("hidden-project", false)]);
  expect((await getManagedPortfolioProjects()).map(({ id }) => id)).toEqual(["simpleblog", "published-project", "hidden-project"]);
  expect((await getPublicPortfolioProjects()).map(({ id }) => id)).toEqual(["published-project"]);
});

test("데모에서 실제 이미지 파일을 반환하고 SVG 파일은 거부한다", async () => {
  const old = process.env.NEXT_PUBLIC_DEMO; process.env.NEXT_PUBLIC_DEMO = "true";
  try {
    const form = new FormData(); form.set("file", new File([Buffer.from([137,80,78,71,13,10,26,10,0])], "cover.png", { type: "image/png" }));
    const result = await upload(new NextRequest("http://localhost/api/portfolio/upload", { method: "POST", body: form }));
    expect(result.status).toBe(200);
    expect((await result.json()).url).toMatch(/^data:image\/png;base64,/);
    const bad = new FormData(); bad.set("file", new File(["<svg />"], "bad.svg", { type: "image/svg+xml" }));
    expect((await upload(new NextRequest("http://localhost/api/portfolio/upload", { method: "POST", body: bad }))).status).toBe(400);
  } finally { if (old === undefined) delete process.env.NEXT_PUBLIC_DEMO; else process.env.NEXT_PUBLIC_DEMO = old; }
});
