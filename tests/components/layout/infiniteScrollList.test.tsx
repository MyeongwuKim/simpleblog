import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { mockAllIsIntersecting } from "react-intersection-observer/test-utils";
import InfiniteScrollList from "@/components/layout/InfiniteScroll/infiniteScrollList";

function renderList(fetchPage: (cursor: string | undefined) => Promise<InfiniteResponse<string>>) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <InfiniteScrollList
        queryKey={["test-list"]}
        fetchPage={fetchPage}
        renderItem={(item) => <p key={item}>{item}</p>}
        skeleton={() => <div />}
        layout="test-list"
        emptyMessage="목록이 비어 있습니다."
      />
    </QueryClientProvider>
  );
}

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
