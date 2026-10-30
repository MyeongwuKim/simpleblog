import { render, screen, fireEvent } from "@testing-library/react";
import TabButtons from "@/components/ui/buttons/TabButtons";

const pushMock = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
  usePathname: () => "/", // 시작 라우트: /
}));

describe("TabButtons Test", () => {
  test("컬렉션 탭 클릭 시 '/collections' 로 이동한다", () => {
    render(<TabButtons />);

    const span = screen.getByText("컬렉션");
    const button = span.closest("button");

    fireEvent.click(button!);

    expect(pushMock).toHaveBeenCalledWith("/collections");
  });

  test("게시글·컬렉션·방명록 메뉴만 표시한다", () => {
    render(<TabButtons />);
    expect(screen.getAllByRole("button")).toHaveLength(3);
    expect(screen.queryByText("프로필")).not.toBeInTheDocument();
    expect(screen.getByText("방명록")).toBeInTheDocument();
  });
});
