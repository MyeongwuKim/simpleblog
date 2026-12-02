import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import CommonPost from "@/app/post/[slug]/_components/commonPost";
import { postDetailQuery, postListKey } from "@/app/lib/queries/post";

const mockReplace = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ replace: mockReplace }) }));
jest.mock("next-auth/react", () => ({ useSession: () => ({ data: {} }) }));
jest.mock("next/dynamic", () => () => () => null);
jest.mock("@/components/write/reactMD", () => () => null);
jest.mock("@/app/post/[slug]/_components/relatedPosts", () => () => null);
jest.mock("@/components/providers/uiProvider", () => ({
  useUI: () => ({ openToast: jest.fn(), openModal: async () => true }),
}));
jest.mock("@/app/lib/fetchers/post", () => ({
  fetchPostContentByPostId: jest.fn(),
  fetchSiblingPost: async () => ({ ok: true, data: { prev: null, next: null } }),
}));

test("글 삭제가 성공하면 기본 목록과 태그·기간별 목록의 캐시에서 글을 즉시 제거한다", async () => {
  const client = new QueryClient();
  const deleted = {
    id: "deleted",
    title: "삭제할 글",
    slug: "deleted",
    preview: null,
    thumbnail: null,
    createdAt: "2026-11-29T00:00:00.000Z",
    images: [],
  };
  const remaining = { ...deleted, id: "remaining", title: "남은 글", slug: "remaining" };
  const deletedDetail = {
    ok: true as const,
    data: {
      ...deleted,
      content: "본문",
      isTemp: false,
      collectionId: null,
      collection: null,
      tag: [],
      thumbData: null,
    },
  };
  const remainingDetail = { ...deletedDetail, data: { ...deletedDetail.data, ...remaining } };
  client.setQueryData(postDetailQuery(deleted.id).queryKey, deletedDetail);
  const remainingDetailKey = postDetailQuery(remaining.id).queryKey;
  client.setQueryData(remainingDetailKey, remainingDetail);

  const keys = [postListKey(), postListKey({ tag: "React" }), postListKey({ datetype: "week" })];
  const firstPage = { ok: true, data: [remaining], nextCursor: remaining.id };
  const pageParams = [undefined, remaining.id];
  for (const key of keys) {
    client.setQueryData(key, {
      pages: [firstPage, { ok: true, data: [deleted], nextCursor: null }],
      pageParams,
    });
  }
  const fetchMock = jest.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(JSON.stringify({ ok: true, data: { post: { id: deleted.id }, tag: [] } }))
  );

  try {
    render(
      <QueryClientProvider client={client}>
        <CommonPost postId={deleted.id} collection={null} />
      </QueryClientProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "삭제" }));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/"));

    expect(fetchMock).toHaveBeenCalledWith(`/api/post/${deleted.id}`, { method: "DELETE" });
    for (const key of keys) {
      expect(client.getQueryData(key)).toEqual({
        pages: [firstPage, { ok: true, data: [], nextCursor: null }],
        pageParams,
      });
      expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    }
    expect(client.getQueryData(remainingDetailKey)).toEqual(remainingDetail);
    expect(client.getQueryState(remainingDetailKey)?.isInvalidated).toBe(false);
  } finally {
    fetchMock.mockRestore();
  }
});
