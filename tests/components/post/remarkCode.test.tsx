import { render, screen, waitFor } from "@testing-library/react";
import RemarkCode from "@/components/write/_components/remark-code";

const mockGetLanguage = jest.fn();
const mockRunmode = jest.fn();
jest.mock("@/app/lib/runmode", () => ({
  __esModule: true,
  default: (...args: unknown[]) => mockRunmode(...args),
  getLanguage: (...args: unknown[]) => mockGetLanguage(...args),
}));

beforeEach(() => jest.clearAllMocks());

test("인라인 코드와 언어 없는 블록은 구문 강조 모듈 없이 읽을 수 있다", () => {
  const { rerender } = render(<RemarkCode inline node={{} as never} children={["inline"]} />);
  expect(screen.getByText("inline")).toBeInTheDocument();
  rerender(<RemarkCode node={{} as never} children={["plain code"]} />);
  expect(screen.getByText("plain code")).toBeInTheDocument();
  expect(mockGetLanguage).not.toHaveBeenCalled();
});

test("언어 있는 블록은 원문을 먼저 표시한 뒤 구문 강조를 적용한다", async () => {
  mockGetLanguage.mockResolvedValue({ parser: {} });
  mockRunmode.mockImplementation((_body, _lang, emit) => emit("const value = 1", "highlight"));
  render(<RemarkCode className="language-js" node={{} as never} children={["const value = 1"]} />);
  expect(screen.getByText("const value = 1")).toBeInTheDocument();
  await waitFor(() => expect(screen.getByText("const value = 1")).toHaveClass("highlight"));
  expect(mockGetLanguage).toHaveBeenCalledWith("js");
});

test("구문 강조 조회가 실패해도 원문과 복사 버튼을 유지한다", async () => {
  mockGetLanguage.mockRejectedValue(new Error("module unavailable"));
  render(<RemarkCode className="language-js" node={{} as never} children={["const value = 2"]} />);
  await waitFor(() => expect(mockGetLanguage).toHaveBeenCalledWith("js"));
  expect(screen.getByText("const value = 2")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
});
