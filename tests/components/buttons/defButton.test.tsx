import { render, screen, fireEvent } from "@testing-library/react";
import DefButton from "@/components/ui/buttons/defButton";

describe("DefButton Test", () => {
  test("text와 아이콘이 렌더링되어야 한다", () => {
    const Icon = () => <svg data-testid="test-icon" />;
    render(<DefButton innerItem="확인" iconEle={<Icon />} />);

    expect(screen.getByText("확인")).toBeInTheDocument();
    expect(screen.getByTestId("test-icon")).toBeInTheDocument();
  });

  test("클릭 시 onClickEvt가 호출되어야 한다", () => {
    const fn = jest.fn();
    render(<DefButton innerItem="버튼" onClickEvt={fn} />);
    fireEvent.click(screen.getByText("버튼"));
    expect(fn).toHaveBeenCalled();
  });

  test("처리 중에는 기존 내용의 자리를 남기고 중복 클릭을 막는다", () => {
    const onClickEvt = jest.fn();
    const { rerender } = render(<DefButton innerItem="저장" isLoading loadingLabel="소개 저장 중" onClickEvt={onClickEvt} />);
    const button = screen.getByRole("button", { name: "소개 저장 중" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("저장")).toBeInTheDocument();
    fireEvent.click(button);
    expect(onClickEvt).not.toHaveBeenCalled();

    rerender(<DefButton innerItem="저장" isLoading={false} onClickEvt={onClickEvt} />);
    expect(screen.getByRole("button", { name: "저장" })).toBeEnabled();
  });

  test("FlowBite outline이 적용된다", () => {
    render(<DefButton innerItem="btn" outline />);
    const button = screen.getByRole("button");

    expect(button.className).toMatch(/outline|border/);
  });

  test("기본 강조 버튼에 블로그의 중립 색상을 적용한다", () => {
    render(<DefButton innerItem="btn" btnColor="cyan" />);
    const button = screen.getByRole("button");

    expect(button.className).toContain("bg-text1");
    expect(button.className).toContain("text-bg-page2");
  });

  test("Tailwind className이 합쳐져야 한다", () => {
    render(<DefButton innerItem="btn" className="bg-red-500" />);
    const button = screen.getByRole("button");
    expect(button.className).toContain("bg-red-500");
  });

  test("theme 오버라이드 snapshot", () => {
    const { container } = render(<DefButton innerItem="btn" />);
    expect(container).toMatchSnapshot();
  });
});
