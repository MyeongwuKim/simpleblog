import { act, render, screen } from "@testing-library/react";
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

test("활성화된 동안 이미지가 전환되고 종료하면 표지로 돌아간다", () => {
  jest.useFakeTimers();
  try {
    const images = ["/cover.webp", "/frame.webp"];
    const { rerender, container } = render(<PortfolioPreviewImages images={images} alt="대표 화면" active={false} />);
    const sequence = container.querySelector(".portfolio-image-sequence");
    expect(sequence).toHaveAttribute("data-preview-index", "0");
    rerender(<PortfolioPreviewImages images={images} alt="대표 화면" active />);
    act(() => jest.advanceTimersByTime(1000));
    expect(sequence).toHaveAttribute("data-preview-index", "1");
    expect(screen.getByText("2 / 2")).toBeInTheDocument();
    rerender(<PortfolioPreviewImages images={images} alt="대표 화면" active={false} />);
    expect(sequence).toHaveAttribute("data-preview-index", "0");
    act(() => jest.advanceTimersByTime(3000));
    expect(sequence).toHaveAttribute("data-preview-index", "0");
    expect(container.querySelector("video")).toBeNull();
  } finally { jest.useRealTimers(); }
});
