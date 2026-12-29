import { fireEvent, render, screen, within, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import PortfolioEditor from "@/app/portfolio/_components/portfolioEditor";
import { MAX_PORTFOLIO_FRAMES, MAX_PORTFOLIO_HIGHLIGHTS } from "@/app/portfolio/_lib/projectInput";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }) }));
jest.mock("@/components/providers/uiProvider", () => ({ useUI: () => ({ openToast: jest.fn() }) }));

test("화면과 기능 추가 버튼은 리스트 끝에 유지되고 등록 문구가 일치한다", () => {
  const scroll = jest.fn();
  HTMLElement.prototype.scrollIntoView = scroll;
  render(<QueryClientProvider client={new QueryClient()}><PortfolioEditor /></QueryClientProvider>);
  const frames = screen.getByRole("button", { name: "화면 추가" });
  const highlights = screen.getByRole("button", { name: "기능 추가" });
  for (let i = 0; i < MAX_PORTFOLIO_FRAMES; i++) fireEvent.click(frames);
  expect(frames).toBeDisabled();
  expect(frames.parentElement?.lastElementChild).toBe(frames);
  expect(screen.getAllByRole("textbox", { name: "화면 이름" })).toHaveLength(MAX_PORTFOLIO_FRAMES);
  fireEvent.click(highlights);
  fireEvent.click(highlights);
  expect(highlights.parentElement?.lastElementChild).toBe(highlights);
  expect(screen.getAllByRole("textbox", { name: "기능 이름" })).toHaveLength(2);
  expect(scroll).toHaveBeenCalledTimes(MAX_PORTFOLIO_FRAMES + 2);
  expect(screen.getByRole("button", { name: "포트폴리오 등록" })).toBeInTheDocument();
});

test("주요 기능과 문제 해결은 개별 추가 버튼으로 생성하고 전체 제한을 공유한다", () => {
  HTMLElement.prototype.scrollIntoView = jest.fn();
  render(<QueryClientProvider client={new QueryClient()}><PortfolioEditor /></QueryClientProvider>);
  const featureSection = screen.getByRole("region", { name: "주요 기능" });
  const problemSection = screen.getByRole("region", { name: "문제 해결" });
  const featureAdd = within(featureSection).getByRole("button", { name: "기능 추가" });
  const problemAdd = within(problemSection).getByRole("button", { name: "문제 해결 추가" });
  fireEvent.click(featureAdd);
  fireEvent.click(problemAdd);
  expect(within(featureSection).getByRole("textbox", { name: "기능 이름" })).toBeInTheDocument();
  expect(within(problemSection).getByRole("textbox", { name: "문제 제목" })).toBeInTheDocument();
  expect(within(problemSection).getByRole("textbox", { name: "원인 및 해결 방법" })).toBeInTheDocument();
  expect(within(featureSection).queryByRole("textbox", { name: "원인 및 해결 방법" })).not.toBeInTheDocument();
  for (let i = 2; i < MAX_PORTFOLIO_HIGHLIGHTS; i++) fireEvent.click(featureAdd);
  expect(featureAdd).toBeDisabled();
  expect(problemAdd).toBeDisabled();
  fireEvent.click(within(problemSection).getByRole("button", { name: "1번째 문제 해결 제거" }));
  expect(featureAdd).toBeEnabled();
  expect(problemAdd).toBeEnabled();
});

test("기존 혼합 데이터를 각 섹션에서 수정한 뒤 원래 유형과 함께 저장한다", async () => {
  const project = { id: "demo", updatedAt: "2026-12-24T00:00:00.000Z", name: "테스트", kind: "web" as const, description: "소개", stack: [], href: "", isPublished: true, isCompleted: true, media: { poster: "/portfolio/simpleblog/posts.webp", frames: [] }, highlights: [
    { type: "problem" as const, title: "문제", description: "발생", solution: "해결" },
    { title: "기존 기능", description: "설명" },
  ] };
  const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue({ ok: true, json: async () => ({ ok: true }) } as Response);
  try {
    render(<QueryClientProvider client={new QueryClient()}><PortfolioEditor project={project} /></QueryClientProvider>);
    fireEvent.click(screen.getByRole("button", { name: "진행 상태: 완료" }));
    fireEvent.click(await screen.findByText("진행 중"));
    const feature = within(screen.getByRole("region", { name: "주요 기능" }));
    const problem = within(screen.getByRole("region", { name: "문제 해결" }));
    expect(feature.getByRole("textbox", { name: "기능 이름" })).toHaveValue("기존 기능");
    expect(problem.getByRole("textbox", { name: "문제 제목" })).toHaveValue("문제");
    fireEvent.change(feature.getByRole("textbox", { name: "기능 이름" }), { target: { value: "수정된 기능" } });
    fireEvent.change(problem.getByRole("textbox", { name: "원인 및 해결 방법" }), { target: { value: "수정된 해결" } });
    fireEvent.click(screen.getByRole("button", { name: "수정 저장" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const body = JSON.parse(fetchMock.mock.calls[0][1]?.body as string);
    expect(body.expectedUpdatedAt).toBe(project.updatedAt);
    expect(body.project).toMatchObject({ isCompleted: false, isPublished: true });
    expect(body.project.highlights).toEqual([{ ...project.highlights[0], solution: "수정된 해결" }, { ...project.highlights[1], title: "수정된 기능" }]);
  } finally { fetchMock.mockRestore(); }
});

test("필수 입력 누락은 브라우저 팝업 대신 인라인으로 표시하고 수정하면 해제한다", () => {
  const fetchSpy = jest.spyOn(global, "fetch");
  render(<QueryClientProvider client={new QueryClient()}><PortfolioEditor /></QueryClientProvider>);
  const name = screen.getByRole("textbox", { name: "프로젝트 이름" });
  expect(name).toHaveAttribute("aria-invalid", "false");
  fireEvent.click(screen.getByRole("button", { name: "포트폴리오 등록" }));
  expect(name).toHaveAttribute("aria-invalid", "true");
  expect(name).toHaveFocus();
  expect(screen.getByText("프로젝트 이름을 입력해 주세요.")).toBeInTheDocument();
  expect(screen.getByText("대표 이미지를 선택해 주세요.")).toBeInTheDocument();
  fireEvent.change(name, { target: { value: "테스트" } });
  expect(name).toHaveAttribute("aria-invalid", "false");
  expect(screen.queryByText("프로젝트 이름을 입력해 주세요.")).not.toBeInTheDocument();
  expect(fetchSpy).not.toHaveBeenCalled();
  fetchSpy.mockRestore();
});

test("이미 올린 프리뷰를 대표로 지정하면 이전 대표 이미지가 프리뷰에 남는다", () => {
  const project = { id: "demo", name: "테스트", kind: "web" as const, description: "소개", stack: [], href: "", isPublished: true, isCompleted: true, highlights: [], media: { poster: "/portfolio/simpleblog/posts.webp", frames: [{ label: "컬렉션", src: "/portfolio/simpleblog/collections.webp" }, { label: "작성", src: "/portfolio/simpleblog/writing.webp" }] } };
  render(<QueryClientProvider client={new QueryClient()}><PortfolioEditor project={project} /></QueryClientProvider>);
  fireEvent.click(screen.getAllByRole("button", { name: "대표 이미지로 지정" })[0]);
  expect(screen.getByRole("img", { name: "대표 이미지 미리보기" })).toHaveAttribute("src", expect.stringContaining(project.media.frames[0].src));
  expect(screen.getByRole("img", { name: "상세 이미지 1 미리보기" })).toHaveAttribute("src", expect.stringContaining(project.media.poster));
  expect(screen.getByRole("img", { name: "상세 이미지 2 미리보기" })).toHaveAttribute("src", expect.stringContaining(project.media.frames[1].src));
  expect(screen.getAllByRole("textbox", { name: "화면 이름" })[0]).toHaveValue("이전 대표 이미지");
});
