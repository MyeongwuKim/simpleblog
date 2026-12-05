import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import PortfolioDeleteButton from "@/app/portfolio/_components/portfolioDeleteButton";

const mockModal = jest.fn();
const mockToast = jest.fn();
const mockRefresh = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mockRefresh }) }));
jest.mock("@/components/providers/uiProvider", () => ({ useUI: () => ({ openModal: mockModal, openToast: mockToast }) }));

test("삭제 확인을 취소하면 요청하지 않고 승인하면 해당 프로젝트만 삭제한다", async () => {
  const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue({ ok: true, json: async () => ({ ok: true, message: "삭제 완료" }) } as Response);
  try {
    mockModal.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    render(<QueryClientProvider client={new QueryClient()}><PortfolioDeleteButton id="project-id" name="테스트" /></QueryClientProvider>);
    const button = screen.getByRole("button", { name: "테스트 삭제" });
    fireEvent.click(button);
    await waitFor(() => expect(mockModal).toHaveBeenCalledTimes(1));
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.click(button);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/portfolio?id=project-id", { method: "DELETE" }));
    expect(mockToast).toHaveBeenCalledWith(false, "삭제 완료");
    expect(mockRefresh).toHaveBeenCalled();
  } finally { fetchMock.mockRestore(); }
});
