import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Postfilter from "@/components/layout/postFilter";

const mockPush = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

function renderFilter(tags: { body: string; _count: { posts: number } }[]) {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
  client.setQueryData(["tag"], { ok: true, data: tags });

  return render(
    <QueryClientProvider client={client}>
      <Postfilter />
    </QueryClientProvider>
  );
}

beforeEach(() => mockPush.mockClear());

test("공개 글이 없는 태그를 숨기고 공개 글이 있는 태그로 이동한다", () => {
  renderFilter([
    { body: "전체", _count: { posts: 2 } },
    { body: "React 입문", _count: { posts: 2 } },
    { body: "사용하지 않는 태그", _count: { posts: 0 } },
    { body: "임시글 전용 태그", _count: { posts: 0 } },
  ]);

  expect(screen.getByRole("button", { name: /전체 글/ })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /사용하지 않는 태그/ })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /임시글 전용 태그/ })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /React 입문/ }));
  expect(mockPush).toHaveBeenCalledWith(`/?tag=${encodeURIComponent("React 입문")}`);
});

test("공개 글이 하나도 없어도 전체 글 필터는 유지한다", () => {
  renderFilter([
    { body: "전체", _count: { posts: 0 } },
    { body: "빈 태그", _count: { posts: 0 } },
  ]);

  expect(screen.getAllByRole("button")).toHaveLength(1);
  expect(screen.getByRole("button", { name: /전체 글/ })).toHaveAttribute("aria-pressed", "true");
});
