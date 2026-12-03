import { render, screen } from "@testing-library/react";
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
