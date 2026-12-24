import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import usePortfolioPages from "@/app/portfolio/_lib/usePortfolioPages";
import PortfolioCircularGallery from "@/app/portfolio/_components/portfolioCircularGallery";
import CompactPortfolioGallery from "@/app/portfolio/_components/compactPortfolioGallery";
import { getPortfolioGalleryEntries, portfolioProjects } from "@/app/portfolio/projects";

jest.mock("next/dynamic", () => ({ __esModule: true, default: () => () => <div data-testid="gallery-renderer" /> }));

const projects = Array.from({ length: 10 }, (_, index) => ({ ...portfolioProjects[0], id: `project-${index}`, name: `프로젝트 ${index + 1}` }));

test("SSR 첫 묶음을 다시 조회하지 않고 다음 커서의 카드만 추가한다", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue({ ok: true, json: async () => ({ ok: true, data: projects.slice(6), nextCursor: null, total: 10 }) } as Response);
  try {
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result, unmount } = renderHook(() => usePortfolioPages({ data: projects.slice(0, 6), nextCursor: projects[5].id, total: 10 }), { wrapper });
    expect(result.current.projects).toHaveLength(6);
    expect(fetchMock).not.toHaveBeenCalled();
    act(() => { result.current.loadMore(); result.current.loadMore(); });
    await waitFor(() => expect(result.current.projects).toHaveLength(10));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/portfolio?cursor=project-5", expect.any(Object));
    expect(result.current.hasMore).toBe(false);
    unmount();
  } finally { fetchMock.mockRestore(); client.clear(); }
});

test("갤러리 카드마다 해당 프로젝트의 완료 또는 진행 중 상태를 표시한다", () => {
  const entries = getPortfolioGalleryEntries([
    { ...projects[0], isCompleted: true },
    { ...projects[1], isCompleted: false },
  ]);
  render(<CompactPortfolioGallery entries={entries} activeIndex={0} onActiveChange={jest.fn()} onOpen={jest.fn()} />);
  expect(screen.getByRole("button", { name: /프로젝트 1/ })).toHaveTextContent("완료");
  expect(screen.getByRole("button", { name: /프로젝트 2/ })).toHaveTextContent("진행 중");
});

test("갤러리 끝에 가까워지면 요청하고 응답을 기다리는 동안 오른쪽에 표시한다", () => {
  const oldMatchMedia = window.matchMedia;
  window.matchMedia = jest.fn().mockImplementation(() => ({ matches: false, addEventListener: jest.fn(), removeEventListener: jest.fn(), addListener: jest.fn(), removeListener: jest.fn() }));
  const onLoadMore = jest.fn();
  const onOpen = jest.fn();
  const initial = getPortfolioGalleryEntries(projects.slice(0, 6));
  try {
    const { rerender, container, unmount } = render(<PortfolioCircularGallery entries={initial} total={10} hasMore loading={false} error={false} onLoadMore={onLoadMore} onOpen={onOpen} />);
    const next = screen.getByRole("button", { name: "다음 전시 화면" });
    for (let i = 0; i < 3; i++) fireEvent.click(next);
    expect(onLoadMore).not.toHaveBeenCalled();
    fireEvent.click(next);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    rerender(<PortfolioCircularGallery entries={initial} total={10} hasMore loading error={false} onLoadMore={onLoadMore} onOpen={onOpen} />);
    fireEvent.click(next);
    expect(container.querySelector(".portfolio-gallery-next-placeholder")).toBeInTheDocument();
    expect(next).toBeDisabled();
    rerender(<PortfolioCircularGallery entries={getPortfolioGalleryEntries(projects)} total={10} hasMore={false} loading={false} error={false} onLoadMore={onLoadMore} onOpen={onOpen} />);
    expect(container.querySelector(".portfolio-gallery-next-placeholder")).toBeNull();
    expect(container.querySelector(".studio-gallery-current")).toHaveTextContent("06 / 10");
    fireEvent.click(next);
    expect(container.querySelector(".studio-gallery-current")).toHaveTextContent("07 / 10");
    unmount();
  } finally { window.matchMedia = oldMatchMedia; }
});
