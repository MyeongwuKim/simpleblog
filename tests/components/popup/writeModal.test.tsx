import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import WriteModal from "@/components/popup/writeModal";

const mockOpenToast = jest.fn();

jest.mock("@/components/providers/uiProvider", () => ({
  useUI: () => ({ openToast: mockOpenToast }),
}));

const collection = {
  id: "507f1f77bcf86cd799439011",
  slug: "React 입문",
  updatedAt: "2026-11-29T00:00:00.000Z",
};

function openCollectionModal() {
  const client = new QueryClient();
  client.setQueryData(["collections", "all"], { ok: true, data: [] });
  const onClose = jest.fn();
  render(
    <QueryClientProvider client={client}>
      <WriteModal
        onClose={onClose}
        preview=""
        thumbnail={null}
        title="새 글"
        collection={null}
      />
    </QueryClientProvider>
  );
  fireEvent.click(screen.getByRole("button", { name: "컬렉션 추가하기" }));
  fireEvent.change(screen.getByPlaceholderText("새로운 컬렉션을 입력하세요"), {
    target: { value: collection.slug },
  });
  return onClose;
}

function mockCollectionRequests() {
  let created = false;
  return jest.spyOn(globalThis, "fetch").mockImplementation(async (_url, options) => {
    if (options?.method === "POST") {
      created = true;
      return new Response(JSON.stringify({ ok: true, data: collection }));
    }
    return new Response(JSON.stringify({ ok: true, data: created ? [collection] : [] }));
  });
}

beforeAll(() => {
  Element.prototype.scrollTo = jest.fn();
});

afterEach(() => {
  onlineManager.setOnline(true);
  jest.restoreAllMocks();
  mockOpenToast.mockClear();
});

test("일시 중단된 최초 추가 요청을 재개해도 중복 안내 없이 컬렉션을 생성한다", async () => {
  onlineManager.setOnline(false);
  const fetchMock = mockCollectionRequests();
  openCollectionModal();

  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "+" }));
  });
  expect(fetchMock).not.toHaveBeenCalled();

  await act(async () => {
    onlineManager.setOnline(true);
  });

  expect(mockOpenToast).not.toHaveBeenCalledWith(
    true,
    "중복된 컬렉션 이름입니다.",
    1
  );
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
    "/api/collections",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ slug: collection.slug }),
    })
  ));
});

test("처음 생성한 컬렉션을 선택하면 글 작성에 서버 ID가 전달된다", async () => {
  const fetchMock = mockCollectionRequests();
  const onClose = openCollectionModal();

  fireEvent.click(screen.getByRole("button", { name: "+" }));
  await screen.findByRole("button", { name: collection.slug });
  fireEvent.click(screen.getByRole("button", { name: "선택" }));
  fireEvent.click(screen.getByRole("button", { name: "작성" }));

  expect(onClose).toHaveBeenCalledWith({
    thumbnail: null,
    collection: `${collection.id},${collection.slug}`,
  });

  fireEvent.click(screen.getByRole("button", { name: "컬렉션 설정" }));
  await screen.findByRole("button", { name: collection.slug });
  fireEvent.change(screen.getByPlaceholderText("새로운 컬렉션을 입력하세요"), {
    target: { value: "  react 입문  " },
  });
  fireEvent.click(screen.getByRole("button", { name: "+" }));

  await waitFor(() => expect(mockOpenToast).toHaveBeenCalledWith(
    true,
    "중복된 컬렉션 이름입니다.",
    1
  ));
  expect(fetchMock.mock.calls.filter(([, options]) => options?.method === "POST"))
    .toHaveLength(1);
});
