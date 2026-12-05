import { act, fireEvent, render, screen } from "@testing-library/react";
import PortfolioPreviewImages from "@/app/portfolio/_components/portfolioPreviewImages";
import { getProjectPreviewImages, getPortfolioGalleryEntries, portfolioProjects } from "@/app/portfolio/projects";

test("대표 이미지와 등록 순서의 상세 이미지를 중복 없이 사용한다", () => {
  const project = portfolioProjects[0];
  expect(getProjectPreviewImages(project)).toEqual([project.media.poster, ...project.media.frames.slice(1).map((frame) => frame.src)]);
});

test("새 대표 이미지는 기존 기능별 갤러리 이미지보다 먼저 표시한다", () => {
  const original = portfolioProjects[0];
  const project = { ...original, media: { ...original.media, poster: "/new-cover.webp" } };
  expect(getProjectPreviewImages(project, true)[0]).toBe("/new-cover.webp");
  expect(getPortfolioGalleryEntries([project])[0]).toMatchObject({ image: "/new-cover.webp", frameIndex: -1 });
  expect(getPortfolioGalleryEntries([original, project])[1].image).toBe("/new-cover.webp");
});

test("상세 이미지 개수와 무관하게 프로젝트 하나당 갤러리 카드 하나만 만든다", () => {
  const project = portfolioProjects[0];
  expect(getPortfolioGalleryEntries([])).toEqual([]);
  expect(getPortfolioGalleryEntries([project])).toEqual([expect.objectContaining({ project, text: project.name, frameIndex: -1 })]);
  const second = { ...project, id: "another", name: "다른 프로젝트" };
  expect(getPortfolioGalleryEntries([project, second]).map((entry) => entry.project.id)).toEqual([project.id, second.id]);
  expect(getProjectPreviewImages(project, true)).toHaveLength(3);
});

test("로드된 이미지 하나만 전환하고 종료하면 표지로 돌아간다", async () => {
  jest.useFakeTimers();
  try {
    const images = ["/cover.webp", "/frame.webp"];
    const { rerender, container } = render(<PortfolioPreviewImages images={images} alt="대표 화면" active={false} />);
    const sequence = container.querySelector(".portfolio-image-sequence");
    expect(sequence).toHaveAttribute("data-preview-index", "0");
    rerender(<PortfolioPreviewImages images={images} alt="대표 화면" active />);
    act(() => jest.advanceTimersByTime(2000));
    expect(sequence).toHaveAttribute("data-preview-index", "0");
    const frame = container.querySelector(".portfolio-preview-frame")!;
    await act(async () => { fireEvent.load(frame); });
    act(() => jest.advanceTimersByTime(2000));
    expect(sequence).toHaveAttribute("data-preview-index", "1");
    expect(screen.getByRole("img", { name: "대표 화면" })).toHaveAttribute("data-active", "false");
    expect(frame).toHaveAttribute("data-active", "true");
    expect(screen.getByText("2 / 2")).toBeInTheDocument();
    rerender(<PortfolioPreviewImages images={images} alt="대표 화면" active={false} />);
    expect(sequence).toHaveAttribute("data-preview-index", "0");
    expect(screen.getByRole("img", { name: "대표 화면" })).toHaveAttribute("data-active", "true");
    expect(frame).toHaveAttribute("data-active", "false");
    act(() => jest.advanceTimersByTime(3000));
    expect(sequence).toHaveAttribute("data-preview-index", "0");
    expect(container.querySelector("video")).toBeNull();
  } finally { jest.useRealTimers(); }
});
