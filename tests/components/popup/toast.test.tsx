import { act, fireEvent, render, screen } from "@testing-library/react";
import Toast from "@/components/popup/toast";

test("성공 알림과 실패 알림의 상태를 구분하고 직접 닫을 수 있다", () => {
  const dismiss = jest.fn();
  const { rerender } = render(<Toast id="one" msg="저장했습니다." isWarning={false} time={3} onDismiss={dismiss} />);
  expect(screen.getByRole("status")).toHaveTextContent("저장했습니다.");
  rerender(<Toast id="two" msg="저장하지 못했습니다." isWarning time={5} onDismiss={dismiss} />);
  expect(screen.getByRole("alert")).toHaveTextContent("저장하지 못했습니다.");
  fireEvent.click(screen.getByRole("button", { name: "알림 닫기" }));
  expect(dismiss).toHaveBeenCalledWith("two");
});

test("알림에 마우스를 올리면 자동 닫힘을 멈추고 벗어나면 다시 시작한다", () => {
  jest.useFakeTimers();
  try {
    const dismiss = jest.fn();
    render(<Toast id="one" msg="완료" isWarning={false} time={3} onDismiss={dismiss} />);
    const toast = screen.getByRole("status");
    fireEvent.mouseEnter(toast);
    act(() => jest.advanceTimersByTime(4000));
    expect(dismiss).not.toHaveBeenCalled();
    fireEvent.mouseLeave(toast);
    act(() => jest.advanceTimersByTime(3000));
    expect(dismiss).toHaveBeenCalledWith("one");
  } finally { jest.useRealTimers(); }
});
