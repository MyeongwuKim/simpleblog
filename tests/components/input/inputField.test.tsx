import InputField from "@/components/ui/input/inputField";
import { render, screen } from "@testing-library/react";
import { HiSearch } from "react-icons/hi";

describe("InputField Test", () => {
  test("기본 렌더링이 잘 되는지 확인한다.", () => {
    render(<InputField type="text" size="md" placeholder="검색" />);

    const input = screen.getByPlaceholderText("검색");
    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute("type", "text");
  });

  test("아이콘 props가 전달되면 아이콘이 렌더링된다.", () => {
    //flowbite icon을 확인할 방법이없음, 아니면 컴포넌트 수정해야함.
    const { container } = render(<InputField type="text" size="md" icon={HiSearch} />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
  });
});

test("플로팅 라벨이 실제 입력창과 연결되고 지정한 id와 값이 유지된다", () => {
  render(<InputField label="프로젝트 이름" id="project-name" type="text" size="sm" placeholder="예: 북마크블로그" defaultValue="기존 프로젝트" />);
  const input = screen.getByRole("textbox", { name: "프로젝트 이름" });
  expect(input).toHaveAttribute("id", "project-name");
  expect(input).toHaveValue("기존 프로젝트");
  expect(screen.getByText("프로젝트 이름")).toHaveAttribute("for", "project-name");
});
