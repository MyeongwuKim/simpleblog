import { useState } from "react";
import TagInput from "@/components/ui/input/tagInput";
import renderWithQuery from "@/tests/test-utils";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

describe("TagInput Test", () => {
  test("TagItem 렌더링을 확인한다.", () => {
    renderWithQuery(<TagInput tags={["nextjs", "react"]} callback={jest.fn()} />);

    expect(screen.getByText("nextjs")).toBeInTheDocument();
    expect(screen.getByText("react")).toBeInTheDocument();
  });

  test("Enter 입력시 Tag 배열값 추가를 확인한다.", async () => {
    const user = userEvent.setup();
    const mockCb = jest.fn();

    renderWithQuery(<TagInput tags={["apple"]} callback={mockCb} />);

    const input = screen.getByPlaceholderText("태그를 입력하세요.");

    await user.type(input, "banana");
    await user.keyboard("{Enter}");

    expect(mockCb).toHaveBeenCalledWith(["apple", "banana"]);
  });

  test("Backspace 입력시 Tag 배열값 삭제를 확인한다.", async () => {
    const user = userEvent.setup();
    const mockCb = jest.fn();

    renderWithQuery(<TagInput tags={["apple", "banana"]} callback={mockCb} />);

    const input = screen.getByPlaceholderText("태그를 입력하세요.");
    await user.click(input);
    await user.keyboard("{Backspace}");

    expect(mockCb).toHaveBeenCalledWith(["apple"]);
  });

  test("자동완성 팝업 렌더링을 확인한다", async () => {
    const user = userEvent.setup();

    renderWithQuery(<TagInput tags={[]} />);

    const input = screen.getByPlaceholderText("태그를 입력하세요.");

    await user.type(input, "banana");
    await waitFor(() => expect(screen.getByTestId("suggestion-popup")).toBeInTheDocument());
  });
});

test("기술 스택은 공백·쉼표·Enter로 태그를 만들고 중복 입력 및 게시글 자동완성 요청을 막는다", async () => {
  const user = userEvent.setup();
  function StackField() { const [tags, setTags] = useState<string[]>([]); return <TagInput tags={tags} callback={setTags} label="기술 스택" splitOnSpace maxTags={4} suggestionsEnabled={false} />; }
  renderWithQuery(<StackField />);
  const input = screen.getByRole("textbox", { name: "기술 스택" });
  await user.type(input, "React TypeScript,Next.js{Enter}React ");
  expect(screen.getByRole("button", { name: "React 제거" })).toBeInTheDocument();
  expect(screen.getAllByText("React")).toHaveLength(1);
  expect(screen.getByRole("button", { name: "TypeScript 제거" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Next.js 제거" })).toBeInTheDocument();
  expect(screen.queryByTestId("suggestion-popup")).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "React 제거" }));
  await waitFor(() => expect(screen.queryByRole("button", { name: "React 제거" })).not.toBeInTheDocument());
});

test("IME 조합 종료 시 쉼표가 포함된 기술 스택은 바로 태그가 된다", () => {
  function StackField() { const [tags, setTags] = useState<string[]>([]); return <TagInput tags={tags} callback={setTags} label="기술 스택" splitOnSpace suggestionsEnabled={false} />; }
  renderWithQuery(<StackField />);
  const input = screen.getByRole("textbox", { name: "기술 스택" });
  fireEvent.compositionStart(input);
  fireEvent.change(input, { target: { value: "React," } });
  fireEvent.compositionEnd(input, { data: "," });
  expect(screen.getByRole("button", { name: "React 제거" })).toBeInTheDocument();
  expect(input).toHaveValue("");
  fireEvent.change(input, { target: { value: "Next.js，" } });
  expect(screen.getByRole("button", { name: "Next.js 제거" })).toBeInTheDocument();
});
