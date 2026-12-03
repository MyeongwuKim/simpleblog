import { fireEvent, render, screen } from "@testing-library/react";
import CompactPortfolioGallery from "@/app/portfolio/_components/compactPortfolioGallery";
import { getPortfolioGalleryEntries, portfolioProjects } from "@/app/portfolio/projects";

test("두 프로젝트는 실제 카드 두 개를 표시하고 각각의 프로젝트로 상세 보기를 호출한다", () => {
  const project = portfolioProjects[0];
  const second = { ...project, id: "second", name: "두 번째 프로젝트" };
  const entries = getPortfolioGalleryEntries([project, second]);
  const onOpen = jest.fn();
  const onActiveChange = jest.fn();
  const { container, rerender } = render(<CompactPortfolioGallery entries={entries} activeIndex={0} onActiveChange={onActiveChange} onOpen={onOpen} />);
  expect(container.querySelectorAll(".studio-compact-card")).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: "두 번째 프로젝트 상세 보기" }));
  expect(onActiveChange).toHaveBeenCalledWith(1);
  expect(onOpen).toHaveBeenCalledWith(entries[1]);
  rerender(<CompactPortfolioGallery entries={[entries[0]]} activeIndex={0} onActiveChange={onActiveChange} onOpen={onOpen} />);
  expect(container.querySelectorAll(".studio-compact-card")).toHaveLength(1);
});
