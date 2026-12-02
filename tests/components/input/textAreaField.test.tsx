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

test("플로팅 라벨과 ref가 실제 여러 줄 입력창을 가리킨다", () => {
  const ref = createRef<HTMLTextAreaElement>();
  render(<TextAreaField label="프로젝트 소개" ref={ref} defaultValue="설명" rows={4} />);
  const input = screen.getByRole("textbox", { name: "프로젝트 소개" });
  expect(ref.current).toBe(input);
  expect(input).toHaveValue("설명");
  expect(input).toHaveAttribute("rows", "4");
});
