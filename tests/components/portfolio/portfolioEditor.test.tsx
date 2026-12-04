import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import PortfolioEditor from "@/app/portfolio/_components/portfolioEditor";
import { MAX_PORTFOLIO_FRAMES } from "@/app/portfolio/_lib/projectInput";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }) }));
jest.mock("@/components/providers/uiProvider", () => ({ useUI: () => ({ openToast: jest.fn() }) }));

test("화면과 기능 추가 버튼은 리스트 끝에 유지되고 등록 문구가 일치한다", () => {
  const scroll = jest.fn();
  HTMLElement.prototype.scrollIntoView = scroll;
  render(<QueryClientProvider client={new QueryClient()}><PortfolioEditor /></QueryClientProvider>);
  const frames = screen.getByRole("button", { name: "화면 추가" });
  const highlights = screen.getByRole("button", { name: "기능 추가" });
  for (let i = 0; i < MAX_PORTFOLIO_FRAMES; i++) fireEvent.click(frames);
  expect(frames).toBeDisabled();
  expect(frames.parentElement?.lastElementChild).toBe(frames);
  expect(screen.getAllByRole("textbox", { name: "화면 이름" })).toHaveLength(MAX_PORTFOLIO_FRAMES);
  fireEvent.click(highlights);
  fireEvent.click(highlights);
  expect(highlights.parentElement?.lastElementChild).toBe(highlights);
  expect(screen.getAllByRole("textbox", { name: "기능 이름" })).toHaveLength(2);
  expect(scroll).toHaveBeenCalledTimes(MAX_PORTFOLIO_FRAMES + 2);
  expect(screen.getByRole("button", { name: "포트폴리오 등록" })).toBeInTheDocument();
});
