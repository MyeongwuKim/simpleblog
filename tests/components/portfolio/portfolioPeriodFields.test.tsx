import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import PortfolioPeriodFields from "@/app/portfolio/_components/portfolioPeriodFields";

jest.mock("@/app/portfolio/_components/vendor/react-bits/SpotlightCard", () =>
  function MockSpotlightCard({ children }: { children: ReactNode }) { return <div>{children}</div>; });

beforeAll(() => {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value: function (this: HTMLDialogElement) { this.open = true; } },
    close: { configurable: true, value: function (this: HTMLDialogElement) { this.open = false; this.dispatchEvent(new Event("close")); } },
  });
});

const period = { startMonth: "2025-06", endMonth: "2025-09" };
const button = (name: string | RegExp) => screen.getByRole("button", { name });

test("시작 월을 선택해야 종료 월을 열 수 있고 같은 월부터 선택할 수 있다", () => {
  const onChange = jest.fn();
  const { rerender } = render(<PortfolioPeriodFields period={{ startMonth: null, endMonth: null }} isCompleted onChange={onChange} />);
  expect(button(/^종료 월/)).toBeDisabled();
  rerender(<PortfolioPeriodFields period={{ ...period, endMonth: null }} isCompleted onChange={onChange} />);
  fireEvent.click(button(/^종료 월/));
  expect(button("이전 연도")).toBeDisabled();
  expect(button("5월")).toBeDisabled();
  fireEvent.click(button("다음 연도"));
  expect(button("5월")).toBeEnabled();
  fireEvent.click(button("이전 연도"));
  fireEvent.click(button("6월"));
  expect(onChange).toHaveBeenCalledWith({ startMonth: "2025-06", endMonth: "2025-06" });
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("진행 중에는 종료 월을 현재로 고정하고 완료로 돌아오면 기존 값을 표시한다", () => {
  const onChange = jest.fn();
  const { rerender } = render(<PortfolioPeriodFields period={period} isCompleted={false} onChange={onChange} />);
  expect(button(/종료 월.*현재/)).toBeDisabled();
  rerender(<PortfolioPeriodFields period={period} isCompleted onChange={onChange} />);
  expect(button(/종료 월.*2025\.09/)).toBeEnabled();
  expect(onChange).not.toHaveBeenCalled();
});

test.each([
  [/^시작 월/, "기간 지우기", null],
  [/^시작 월/, "10월", "2025-10"],
  [/^종료 월/, "종료 월 지우기", "2025-06"],
] as const)("%s 달력에서 %s 선택 시 종료 월과 시작 월을 정리한다", (field, action, startMonth) => {
  const onChange = jest.fn();
  render(<PortfolioPeriodFields period={period} isCompleted onChange={onChange} />);
  fireEvent.click(button(field));
  fireEvent.click(button(action));
  expect(onChange).toHaveBeenCalledWith({ startMonth, endMonth: null });
});
