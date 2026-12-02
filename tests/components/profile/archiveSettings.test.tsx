import { fireEvent, render, screen } from "@testing-library/react";
import AdminWorkspace from "@/components/layout/adminWorkspace";
import IntroCard from "@/components/ui/profile/introCard";
import SocialForm from "@/components/ui/profile/socialForm";

const mutate = jest.fn();
jest.mock("@/components/ui/profile/query", () => ({ useProfileMutate: () => ({ mutate }) }));
jest.mock("@/components/providers/uiProvider", () => ({ useUI: () => ({ openToast: jest.fn() }) }));

beforeEach(() => mutate.mockClear());

test.each([
  ["settings", "설정"],
  ["drafts", "임시글"],
  ["portfolio", "포트폴리오 관리"],
] as const)("%s 화면에는 해당 기능의 제목과 본문만 표시한다", (active, title) => {
  render(<AdminWorkspace active={active}><p>화면 본문</p></AdminWorkspace>);
  expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
  expect(screen.getByText("화면 본문")).toBeInTheDocument();
  expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});

test("프로필 편집을 취소할 때 변경 사항을 저장하지 않는다", () => {
  render(<IntroCard title="개발 기록" introduce="소개" pImg={null} />);
  fireEvent.click(screen.getByRole("button", { name: "수정" }));
  fireEvent.change(screen.getByRole("textbox", { name: "블로그 제목" }), { target: { value: "변경된 제목" } });
  fireEvent.click(screen.getByRole("button", { name: "취소" }));
  expect(screen.getByRole("heading", { name: "개발 기록" })).toBeInTheDocument();
  expect(mutate).not.toHaveBeenCalled();
});

test("소셜 정보 편집을 취소하면 기존 주소를 유지한다", () => {
  render(<SocialForm github="https://github.com/demo" instagram={null} notion={null} />);
  fireEvent.click(screen.getByRole("button", { name: "수정" }));
  fireEvent.change(screen.getByRole("textbox", { name: "GitHub" }), { target: { value: "changed" } });
  fireEvent.click(screen.getByRole("button", { name: "취소" }));
  expect(screen.getByText("https://github.com/demo")).toBeInTheDocument();
  expect(mutate).not.toHaveBeenCalled();
});
