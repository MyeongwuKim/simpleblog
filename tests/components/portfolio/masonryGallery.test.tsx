import { act, fireEvent, render, screen } from "@testing-library/react";
import PortfolioMasonryGallery from "@/app/portfolio/_components/portfolioMasonryGallery";
import { portfolioProjects } from "@/app/portfolio/projects";

test("실제 카드 높이만큼 Masonry 행을 할당하고 크기가 바뀌면 다시 측정한다", () => {
  const first = portfolioProjects[0];
  const second = { ...first, id: "second", name: "두 번째 프로젝트" };
  const heights: Record<string, number> = { [first.id]: 400, second: 510 };
  const offsetHeight = jest.spyOn(HTMLElement.prototype, "offsetHeight", "get")
    .mockImplementation(function (this: HTMLElement) { return heights[this.dataset.projectId ?? ""] ?? 0; });
  const OriginalResizeObserver = global.ResizeObserver;
  let remeasure = () => {};
  global.ResizeObserver = class {
    constructor(callback: ResizeObserverCallback) { remeasure = () => callback([], this as unknown as ResizeObserver); }
    observe() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  try {
    const onOpen = jest.fn();
    const { container, unmount } = render(<PortfolioMasonryGallery projects={[first, second]} onOpen={onOpen} />);
    const cards = container.querySelectorAll<HTMLElement>(".portfolio-masonry-item");
    expect(cards).toHaveLength(2);
    expect(cards[0].style.gridRowEnd).toBe("span 50");
    expect(cards[1].style.gridRowEnd).toBe("span 64");
    heights.second = 322;
    act(() => remeasure());
    expect(cards[1].style.gridRowEnd).toBe("span 41");
    fireEvent.click(screen.getByRole("button", { name: "두 번째 프로젝트 상세 보기" }));
    expect(onOpen).toHaveBeenCalledWith(second);
    unmount();
  } finally {
    offsetHeight.mockRestore();
    global.ResizeObserver = OriginalResizeObserver;
  }
});
