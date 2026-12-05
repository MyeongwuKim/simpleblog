import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { mockAllIsIntersecting } from "react-intersection-observer/test-utils";
import InfiniteScrollList from "@/components/layout/InfiniteScroll/infiniteScrollList";

function renderList(fetchPage: (cursor: string | undefined) => Promise<InfiniteResponse<string>>, firstPage?: InfiniteResponse<string>, firstPageUpdatedAt?: number) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <InfiniteScrollList
        queryKey={["test-list"]}
        fetchPage={fetchPage}
        firstPage={firstPage}
        firstPageUpdatedAt={firstPageUpdatedAt}
        renderItem={(item) => <p key={item}>{item}</p>}
        skeleton={() => <div />}
        layout="test-list"
        emptyState={{ kind: "post", title: "목록이 비어 있습니다.", description: "새로운 기록을 기다려 주세요." }}
      />
    </QueryClientProvider>
  );
}

test("서버에서 받은 최신 첫 목록을 즉시 표시하고 중복 API 요청을 하지 않는다", () => {
  const fetchPage = jest.fn();
  renderList(fetchPage, { ok: true, data: ["서버 항목"], nextCursor: null }, Date.now());
  expect(screen.getByText("서버 항목")).toBeInTheDocument();
  expect(fetchPage).not.toHaveBeenCalled();
});

test("오래된 사전 로딩 응답은 먼저 보여주되 최신 목록을 다시 조회한다", async () => {
  const fetchPage = jest.fn().mockResolvedValue({ ok: true, data: ["새 항목"], nextCursor: null });
  renderList(fetchPage, { ok: true, data: ["이전 항목"], nextCursor: null }, Date.now() - 6 * 60 * 1000);
  expect(screen.getByText("이전 항목")).toBeInTheDocument();
  expect(await screen.findByText("새 항목")).toBeInTheDocument();
  expect(fetchPage).toHaveBeenCalledTimes(1);
});

test("첫 페이지가 실패하면 빈 목록 대신 오류를 표시하고 다시 조회한다", async () => {
  const fetchPage = jest.fn<Promise<InfiniteResponse<string>>, [string | undefined]>()
    .mockResolvedValueOnce({ ok: false, data: [], error: "첫 페이지 실패" })
    .mockResolvedValueOnce({ ok: true, data: ["첫 항목"], nextCursor: null });
  renderList(fetchPage);

  expect(await screen.findByRole("alert")).toHaveTextContent("첫 페이지 실패");
  expect(screen.queryByText("목록이 비어 있습니다.")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));

  expect(await screen.findByText("첫 항목")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(fetchPage.mock.calls).toEqual([[undefined], [undefined]]);
});

test("다음 페이지가 실패하면 기존 항목을 유지하고 실패한 커서만 다시 조회한다", async () => {
  const scrollHeight = jest.spyOn(document.documentElement, "scrollHeight", "get")
    .mockReturnValue(window.innerHeight + 100);
  const fetchPage = jest.fn<Promise<InfiniteResponse<string>>, [string | undefined]>()
    .mockResolvedValueOnce({ ok: true, data: ["첫 항목"], nextCursor: "next" })
    .mockResolvedValueOnce({ ok: false, data: [], error: "다음 페이지 실패" })
    .mockResolvedValueOnce({ ok: true, data: ["다음 항목"], nextCursor: null });

  try {
    renderList(fetchPage);
    expect(await screen.findByText("첫 항목")).toBeInTheDocument();
    mockAllIsIntersecting(true);

    expect(await screen.findByRole("alert")).toHaveTextContent("다음 페이지 실패");
    expect(screen.getByText("첫 항목")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));

    expect(await screen.findByText("다음 항목")).toBeInTheDocument();
    expect(screen.getAllByText("첫 항목")).toHaveLength(1);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(fetchPage.mock.calls).toEqual([[undefined], ["next"], ["next"]]);
  } finally {
    scrollHeight.mockRestore();
  }
});

test("성공한 빈 목록에 공통 빈 상태와 설명을 표시한다", () => {
  const fetchPage = jest.fn();
  renderList(fetchPage, { ok: true, data: [], nextCursor: null }, Date.now());
  expect(screen.getByRole("status")).toHaveTextContent("목록이 비어 있습니다.");
  expect(screen.getByText("새로운 기록을 기다려 주세요.")).toBeInTheDocument();
  expect(fetchPage).not.toHaveBeenCalled();
});
