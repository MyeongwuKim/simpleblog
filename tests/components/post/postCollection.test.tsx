import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import PostPage from "@/app/post/[slug]/page";
import { getCachedPostDetail } from "@/app/lib/server/postDetail";
import PostDetailProvider from "@/components/providers/postDetailProvider";

const mockFindPost = jest.fn();

jest.mock("@/app/lib/db", () => ({
  db: { post: { findUnique: (...args: unknown[]) => mockFindPost(...args) } },
}));
jest.mock("@/app/lib/fetchers/post", () => ({
  fetchPostContentByPostId: jest.fn(),
  fetchSiblingPost: async () => ({ ok: true, data: { prev: null, next: null } }),
}));
jest.mock("@/app/lib/server/postDetail", () => ({ getCachedPostDetail: jest.fn() }));
jest.mock("@/components/write/reactMD", () => () => null);
jest.mock("@/app/post/[slug]/_components/relatedPosts", () => () => null);
jest.mock("@/components/providers/uiProvider", () => ({ useUI: () => ({}) }));
jest.mock("next-auth/react", () => ({ useSession: () => ({ data: {} }) }));
jest.mock("next/dynamic", () => () => () => null);
jest.mock("next/navigation", () => ({ useRouter: () => ({}) }));

const post = {
  id: "post-id",
  slug: "test-post",
  title: "테스트 글",
  preview: null,
  isTemp: false,
  thumbnail: null,
  createdAt: new Date("2026-11-29T00:00:00Z"),
  updatedAt: new Date("2026-11-29T00:00:00Z"),
};
const collection = { id: "collection-id", slug: "test-collection" };
const collectionTitle = "테스트 컬렉션";

test.each([
  { name: "새로 연결된 컬렉션을 표시한다", current: collection, cached: null },
  { name: "연결이 해제된 컬렉션을 숨긴다", current: null, cached: collection },
])("글 상세의 본문 캐시가 오래됐을 때 $name", async ({ current, cached }) => {
  mockFindPost.mockImplementationOnce(async ({ select }) =>
    Object.fromEntries(
      Object.entries({ ...post, collection: current }).filter(([field]) => select[field])
    )
  );
  jest.mocked(getCachedPostDetail).mockResolvedValueOnce({
    ...post,
    createdAt: post.createdAt.toISOString(),
    content: "캐시된 글 본문",
    images: [],
    tag: [],
    thumbData: null,
    collectionId: cached?.id ?? null,
    collection: cached,
  });
  const client = new QueryClient();
  client.setQueryData(["collections", collection.id], {
    ok: true,
    data: { title: "컬렉션 상세 캐시", items: [post] },
  });
  client.setQueryData(["collections", collection.id, "posts"], {
    ok: true,
    data: { title: collectionTitle, items: [post] },
  });

  const page = await PostPage({ params: Promise.resolve({ slug: post.slug }) });
  render(
    <QueryClientProvider client={client}>
      <PostDetailProvider>{page}</PostDetailProvider>
    </QueryClientProvider>
  );

  expect(screen.getByRole("heading", { name: post.title })).toBeInTheDocument();
  if (current) {
    expect(screen.getByRole("link", { name: collectionTitle }))
      .toHaveAttribute("href", `/collections/${collection.slug}`);
  } else {
    expect(screen.queryByRole("button", { name: "펼치기" })).not.toBeInTheDocument();
  }
});
