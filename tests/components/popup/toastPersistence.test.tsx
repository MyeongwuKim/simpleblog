import { fireEvent, render, screen } from "@testing-library/react";
import MyProvider from "@/components/myprovider";
import { useUI } from "@/components/providers/uiProvider";

jest.mock("next-themes", () => ({ ThemeProvider: ({ children }: { children: React.ReactNode }) => children }));
jest.mock("next/navigation", () => ({
  useServerInsertedHTML: jest.fn(),
  usePathname: () => "/portfolio/manage",
  useSearchParams: () => new URLSearchParams(),
}));

function Content({ label }: { label: string }) {
  const { openToast } = useUI();
  return <button onClick={() => openToast(false, "포트폴리오를 등록했습니다.")}>{label}</button>;
}

test("서버 새로고침에 따른 provider 재렌더링에도 표시 중인 토스트를 유지한다", () => {
  const { rerender } = render(<MyProvider><Content label="등록" /></MyProvider>);
  fireEvent.click(screen.getByRole("button", { name: "등록" }));
  expect(screen.getByRole("status")).toHaveTextContent("포트폴리오를 등록했습니다.");
  rerender(<MyProvider><Content label="관리" /></MyProvider>);
  expect(screen.getByRole("status")).toHaveTextContent("포트폴리오를 등록했습니다.");
});

test("상세 모달이 열리면 현재 알림을 모달 위에서도 확인할 수 있다", async () => {
  const { findByRole } = render(<MyProvider><Content label="등록" /><dialog open aria-label="상세" /></MyProvider>);
  fireEvent.click(screen.getByRole("button", { name: "등록" }));
  const toast = await findByRole("status");
  expect(screen.getByRole("dialog")).toContainElement(toast);
});
