import { render, screen } from "@testing-library/react";
import PortfolioEditPage from "@/app/portfolio/manage/[id]/page";

const mockFindMany = jest.fn();
const mockFindUnique = jest.fn();
const mockNotFound = jest.fn(() => { throw new Error("not found"); });
jest.mock("@/app/lib/db", () => ({ db: { portfolioProjectRecord: { findMany: (...args: unknown[]) => mockFindMany(...args), findUnique: (...args: unknown[]) => mockFindUnique(...args) } } }));
jest.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
jest.mock("next/navigation", () => ({ notFound: () => mockNotFound() }));
jest.mock("@/app/portfolio/_components/portfolioEditor", () => ({ __esModule: true, default: ({ project }: { project: { name: string } }) => <div>{project.name}</div> }));

const id = "a12f978c-65d4-48ed-a99c-707d54082afe";
const record = { id, updatedAt: new Date(0), name: "비공개 수정 대상", kind: "web", description: "설명", stack: [], href: "", poster: "/portfolio/simpleblog/posts.webp", video: null, frames: [], highlights: [], isPublished: false };
const page = (target = id) => PortfolioEditPage({ params: Promise.resolve({ id: target }), searchParams: Promise.resolve({}) });
const originalDemo = process.env.NEXT_PUBLIC_DEMO;
beforeEach(() => { jest.clearAllMocks(); process.env.NEXT_PUBLIC_DEMO = "false"; mockFindMany.mockResolvedValue([record]); mockFindUnique.mockResolvedValue(record); });
afterEach(() => { if (originalDemo === undefined) delete process.env.NEXT_PUBLIC_DEMO; else process.env.NEXT_PUBLIC_DEMO = originalDemo; });

test("수정 화면은 공개 여부와 관계없이 선택한 ID 한 건만 조회한다", async () => {
  render(await page());
  expect(screen.getByText(record.name)).toBeInTheDocument();
  expect(mockFindUnique).toHaveBeenCalledTimes(1);
  expect(mockFindUnique).toHaveBeenCalledWith({ where: { id } });
  expect(mockFindMany).not.toHaveBeenCalled();
});

test("등록되지 않은 ID는 전체 조회 없이 notFound로 처리한다", async () => {
  mockFindUnique.mockResolvedValue(null);
  mockFindMany.mockResolvedValue([]);
  await expect(page()).rejects.toThrow("not found");
  expect(mockFindMany).not.toHaveBeenCalled();
});

test("데모 정적 프로젝트는 저장본이 없는 경우만 예시로 열 수 있다", async () => {
  process.env.NEXT_PUBLIC_DEMO = "true";
  mockFindUnique.mockResolvedValue(null);
  mockFindMany.mockResolvedValue([]);
  render(await page("simpleblog"));
  expect(screen.getByText("북마크블로그")).toBeInTheDocument();
  expect(mockFindUnique).toHaveBeenCalledWith({ where: { id: "simpleblog" } });
  expect(mockFindMany).not.toHaveBeenCalled();
});
