import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import PostCollectionNav from "@/app/post/[slug]/_components/postCollectionNav";
import PostSide from "@/app/post/[slug]/_components/postSide";
import ReadingProgress from "@/app/post/[slug]/_components/readingProgress";
import PostDetailProvider from "@/components/providers/postDetailProvider";
import { collectionPostsQuery } from "@/app/lib/queries/collections";

test("컬렉션의 실제 읽기 순서에 따라 현재 글과 양쪽 이동 주소를 표시한다", () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  client.setQueryData(collectionPostsQuery("series").queryKey, { ok: true, data: { title: "React 기록", items: [
    { id: "1", title: "첫 글", slug: "first" }, { id: "2", title: "두 번째 글", slug: "second" }, { id: "3", title: "마지막 글", slug: "third" },
  ] } });
  render(<QueryClientProvider client={client}><PostDetailProvider><PostCollectionNav collectionId="series" slug="react" postId="2" /></PostDetailProvider></QueryClientProvider>);
  expect(screen.getByRole("link", { name: "이전 컬렉션 글" })).toHaveAttribute("href", "/post/first");
  expect(screen.getByRole("link", { name: "다음 컬렉션 글" })).toHaveAttribute("href", "/post/third");
  fireEvent.click(screen.getByRole("button", { name: "전체 글 보기" }));
  expect(screen.getByRole("button", { name: "목록 접기" })).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByRole("link", { name: /두 번째 글/ })).toHaveAttribute("aria-current", "page");
});

test("목차는 렌더링된 실제 제목 ID를 사용하고 펼치기 상태를 표시한다", () => {
  render(<><PostSide content="## 첫 제목" /><div id="post-body"><h2 id="first-custom-heading">첫 제목</h2></div></>);
  const toggle = screen.getByRole("button", { name: /목차/ });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(screen.getByRole("button", { name: "첫 제목" })).toBeInTheDocument();
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "true");
});

test("읽기 진행률은 본문 길이와 화면에 도달한 위치를 반영한다", async () => {
  const rect = jest.spyOn(HTMLElement.prototype, "getBoundingClientRect");
  let scrollY = 0;
  const scrollDescriptor = Object.getOwnPropertyDescriptor(window, "scrollY")!;
  Object.defineProperty(window, "scrollY", { configurable: true, get: () => scrollY });
  rect.mockImplementation(() => ({ top: window.innerHeight - scrollY, bottom: window.innerHeight + 1000 - scrollY, height: 1000 } as DOMRect));
  try {
    render(<><ReadingProgress postId="post" /><div id="post-body">본문</div></>);
    const progress = screen.getByRole("progressbar", { name: "읽기 진행률" });
    expect(progress).toHaveAttribute("aria-valuenow", "0");
    scrollY = 500;
    fireEvent.scroll(window);
    await waitFor(() => expect(progress).toHaveAttribute("aria-valuenow", "50"));
    scrollY = 1500;
    fireEvent.scroll(window);
    await waitFor(() => expect(progress).toHaveAttribute("aria-valuenow", "100"));
  } finally { rect.mockRestore(); Object.defineProperty(window, "scrollY", scrollDescriptor); }
});
