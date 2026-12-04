import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import GitHubActivity from "@/components/layout/githubActivity";
import type { GitHubActivityData } from "@/app/lib/githubActivity";

const days: GitHubActivityData["days"] = Array.from({ length: 365 }, (_, index) => ({
  date: new Date(Date.UTC(2025, 11, 5) + index * 86_400_000).toISOString().slice(0, 10),
  count: index % 2 ? 2 : 0,
  level: index % 2 ? 1 : 0,
}));

function renderActivity() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><GitHubActivity username="MyeongwuKim" /></QueryClientProvider>);
}

test("실제 365일 활동을 표시하고 키보드로 날짜를 이동할 수 있다", async () => {
  const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue({ ok: true, json: async () => ({ ok: true, data: { username: "MyeongwuKim", days, total: 364, activeDays: 182 } }) } as Response);
  try {
    const { container } = renderActivity();
    const last = days.at(-1)!;
    const lastCell = await screen.findByRole("button", { name: `${last.date}, 기여 ${last.count}건` });
    expect(screen.getByRole("heading", { name: "쌓아온 기록" })).toBeInTheDocument();
    expect(container.querySelectorAll("button[data-contribution-date]")).toHaveLength(365);
    expect(container.querySelectorAll("button[data-sparkle=true]").length).toBeGreaterThan(0);
    expect(container.querySelector("button[data-level='0'][data-sparkle=true]")).toBeNull();
    expect(lastCell).toHaveAttribute("tabindex", "0");
    fireEvent.keyDown(lastCell, { key: "ArrowLeft" });
    const previous = days[357];
    expect(screen.getByRole("button", { name: `${previous.date}, 기여 ${previous.count}건` })).toHaveFocus();
    expect(screen.getByText("364")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/github/activity", expect.any(Object));
  } finally { fetchMock.mockRestore(); }
});

test("외부 조회 실패 시 허위 잔디 대신 안내와 다시 시도 버튼을 표시한다", async () => {
  const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue({ ok: false, json: async () => ({ ok: false }) } as Response);
  try {
    renderActivity();
    expect(await screen.findByText("지금은 GitHub 활동을 불러올 수 없습니다.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "다시 시도" })).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: /최근 365일/ })).not.toBeInTheDocument();
  } finally { fetchMock.mockRestore(); }
});
