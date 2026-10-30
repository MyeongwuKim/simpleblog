import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { TextAreaField } from "@/components/ui/input/textAreaField";

test("공용 입력창에서 호출부의 클래스와 textarea ref를 유지한다", () => {
  const ref = createRef<HTMLTextAreaElement>();
  render(<TextAreaField ref={ref} className="write-title" aria-label="글 제목" defaultValue="기존 제목" />);
  const input = screen.getByRole("textbox", { name: "글 제목" });
  expect(input).toHaveClass("write-title");
  expect(ref.current).toBe(input);
  expect(ref.current?.value).toBe("기존 제목");
});
