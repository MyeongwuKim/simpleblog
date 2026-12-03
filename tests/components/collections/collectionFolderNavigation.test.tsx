import { fireEvent, render, screen } from "@testing-library/react";
import CollectionCardItem from "@/components/ui/items/collectionCardItem";
import type { FolderProps } from "@/components/ui/vendor/react-bits/Folder";
import PageHeading from "@/components/layout/pageHeading";
import { getDeliveryDomain } from "@/app/hooks/useUtil";

const mockPush = jest.fn();
const mockPreload = jest.fn();
jest.mock("react-dom", () => ({ ...jest.requireActual("react-dom"), preload: (...args: unknown[]) => mockPreload(...args) }));
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("next/dynamic", () => () => function FolderStub({ onFolderClick, folderAriaLabel, onItemClick, items = [] }: FolderProps) {
  return <><button type="button" onClick={onFolderClick}>{folderAriaLabel}</button><button type="button" onClick={() => onItemClick?.(items[0], 0)}>미리보기 글</button></>;
});

test("목록 제목은 설명이 없으면 빈 문단을 만들지 않는다", () => {
  const { container, rerender } = render(<PageHeading id="title" title="컬렉션" meta="최근 업데이트순" />);
  expect(screen.getByRole("heading", { name: "컬렉션" })).toBeInTheDocument();
  expect(container.querySelector("header > p")).toBeNull();
  rerender(<PageHeading id="title" title="설정" description="설정 안내" />);
  expect(screen.getByText("설정 안내")).toBeInTheDocument();
});

test("폴더 본체와 제목은 전체 컬렉션으로 이동하고 펼친 문서는 해당 글로 이동한다", () => {
  render(<CollectionCardItem id="collection" updatedAt="2026-12-01T00:00:00.000Z" slug="series" title="개발 기록" thumbnail={null} _count={{ posts: 1 }} previewPosts={[{ id: "post", title: "첫 글", slug: "first", thumbnail: null }]} />);
  fireEvent.click(screen.getByRole("button", { name: "개발 기록 컬렉션 전체 보기" }));
  expect(mockPush).toHaveBeenLastCalledWith("/collections/series");
  expect(screen.getByRole("link", { name: "개발 기록" })).toHaveAttribute("href", "/collections/series");
  fireEvent.click(screen.getByRole("button", { name: "미리보기 글" }));
  expect(mockPush).toHaveBeenLastCalledWith("/post/first");
});

test("첫 행의 미리보기 이미지만 폴더 모듈 로딩보다 앞서 요청한다", () => {
  mockPreload.mockClear();
  const props = { id: "collection", updatedAt: "2026-12-01T00:00:00.000Z", slug: "series", title: "개발 기록", thumbnail: null, _count: { posts: 2 }, previewPosts: [{ id: "post", title: "첫 글", slug: "first", thumbnail: "cover" }, { id: "no-cover", title: "두 번째 글", slug: "second", thumbnail: null }] };
  const { rerender } = render(<CollectionCardItem {...props} />);
  expect(mockPreload).not.toHaveBeenCalled();
  rerender(<CollectionCardItem {...props} preloadPreview />);
  expect(mockPreload).toHaveBeenCalledTimes(1);
  expect(mockPreload).toHaveBeenCalledWith(getDeliveryDomain("cover", "thumbnail"), { as: "image" });
});
