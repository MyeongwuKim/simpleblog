import { act, fireEvent, render, screen, within } from "@testing-library/react";
import ProjectDetailsDialog from "@/app/portfolio/_components/projectDetailsDialog";
import { portfolioProjects } from "@/app/portfolio/projects";

jest.mock("next/dynamic", () => () => () => null);
jest.mock("next/navigation", () => ({ useRouter: () => ({ prefetch: jest.fn() }) }));

beforeEach(() => {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value: function (this: HTMLDialogElement) { this.setAttribute("open", ""); } },
    close: { configurable: true, value: function (this: HTMLDialogElement) { this.removeAttribute("open"); } },
  });
});

test("일반 방문자는 상세 팝업에서 수정 링크를 볼 수 없다", () => {
  render(<ProjectDetailsDialog project={portfolioProjects[0]} onClose={jest.fn()} />);
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "프로젝트 수정" })).not.toBeInTheDocument();
});

test("로그인한 작성자에게 해당 프로젝트 ID의 수정 화면으로 이어지는 링크를 표시한다", () => {
  const project = { ...portfolioProjects[0], id: "ab5f978c-65d4-48ed-a99c-707d54082afe" };
  render(<ProjectDetailsDialog project={project} canEdit onClose={jest.fn()} />);
  expect(screen.getByRole("link", { name: "프로젝트 수정" })).toHaveAttribute("href", `/portfolio/manage/${project.id}?from=detail`);
});

test("상세 이미지 확대 팝업에서 Escape를 눌러도 기존 상세 모달은 유지한다", () => {
  const onClose = jest.fn();
  const project = portfolioProjects[0];
  render(<ProjectDetailsDialog project={project} onClose={onClose} />);
  fireEvent.click(screen.getByRole("button", { name: /확대 보기/ }));
  expect(screen.getAllByRole("dialog")).toHaveLength(2);
  const lightbox = screen.getByRole("dialog", { name: /확대 보기/ });
  fireEvent(lightbox, new Event("cancel", { bubbles: true, cancelable: true }));
  expect(screen.getAllByRole("dialog")).toHaveLength(1);
  expect(onClose).not.toHaveBeenCalled();
  expect(document.body.style.overflow).toBe("hidden");
});

test("기존 기능과 문제 해결을 각 섹션에서 표시한다", () => {
  const project = { ...portfolioProjects[0], highlights: [
    { title: "기존 기능", description: "기능 설명" },
    { type: "problem" as const, title: "지연 문제", description: "문제 배경", solution: "해결 방법", result: "검증 완료" },
  ] };
  render(<ProjectDetailsDialog project={project} onClose={jest.fn()} />);
  const features = within(screen.getByRole("region", { name: "주요 기능" }));
  const problems = within(screen.getByRole("region", { name: "문제 해결" }));
  expect(features.getByText("기존 기능")).toBeInTheDocument();
  expect(features.queryByText("지연 문제")).not.toBeInTheDocument();
  expect(problems.getByText("지연 문제")).toBeInTheDocument();
  expect(problems.getByText("해결 방법")).toBeInTheDocument();
  expect(problems.getByText("검증 완료")).toBeInTheDocument();
  expect(problems.queryByText("기존 기능")).not.toBeInTheDocument();
});

test("비어 있는 섹션은 상세 팝업에서 숨긴다", () => {
  render(<ProjectDetailsDialog project={portfolioProjects[0]} onClose={jest.fn()} />);
  expect(screen.getByRole("region", { name: "주요 기능" })).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "문제 해결" })).not.toBeInTheDocument();
});

test("상세 화면의 자동 재생은 2초마다 전환하며 직접 선택하거나 확대하면 멈춘다", async () => {
  jest.useFakeTimers();
  try {
    const project = portfolioProjects[0];
    const { container } = render(<ProjectDetailsDialog project={project} onClose={jest.fn()} />);
    const controls = within(screen.getByRole("region", { name: "프로젝트 화면 미리보기" }));
    const first = controls.getByRole("button", { name: "게시글 탐색" });
    const second = controls.getByRole("button", { name: "컬렉션" });
    const third = controls.getByRole("button", { name: "마크다운 작성" });
    await act(async () => {
      container.querySelectorAll(".portfolio-detail-frame-controls img").forEach((img) => fireEvent.load(img));
    });
    expect(first).toHaveAttribute("aria-pressed", "true");
    act(() => jest.advanceTimersByTime(1999));
    expect(first).toHaveAttribute("aria-pressed", "true");
    act(() => jest.advanceTimersByTime(1));
    expect(second).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(third);
    act(() => jest.advanceTimersByTime(4000));
    expect(third).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(controls.getByRole("button", { name: "자동 재생 시작" }));
    act(() => jest.advanceTimersByTime(2000));
    expect(first).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: /확대 보기/ }));
    act(() => jest.advanceTimersByTime(4000));
    expect(screen.getAllByRole("dialog")).toHaveLength(2);
    expect(first).toHaveAttribute("aria-pressed", "true");
  } finally { jest.useRealTimers(); }
});
