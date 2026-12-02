import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Session } from "next-auth";
import CommentsLayout from "@/app/comments/_components/commentsLayout";

let mockSessionState: { data: Session | null; status: "loading" | "authenticated" | "unauthenticated" };

jest.mock("next-auth/react", () => ({ useSession: () => mockSessionState }));
jest.mock("@/components/providers/uiProvider", () => ({ useUI: () => ({ openToast: jest.fn() }) }));
jest.mock("next/dynamic", () => () => () => null);

test("세션 확인 중에는 입력창을 숨기고 확인된 로그인 상태에 맞는 폼을 표시한다", () => {
  mockSessionState = { data: null, status: "loading" };
  const client = new QueryClient();
  const { rerender } = render(<CommentsLayout />, {
    wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });

  expect(screen.getByRole("status", { name: "작성자 정보 확인 중" })).toBeInTheDocument();
  expect(screen.queryByRole("textbox", { name: "이름" })).not.toBeInTheDocument();
  expect(screen.queryByRole("textbox", { name: "내용" })).not.toBeInTheDocument();

  mockSessionState = { data: { user: { name: "작성자" }, expires: "2099-01-01" }, status: "authenticated" };
  rerender(<CommentsLayout />);
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  expect(screen.queryByRole("textbox", { name: "이름" })).not.toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "내용" })).toBeInTheDocument();

  mockSessionState = { data: null, status: "unauthenticated" };
  rerender(<CommentsLayout />);
  expect(screen.getByRole("textbox", { name: "이름" })).toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "내용" })).toBeInTheDocument();
});

test("내용에 입력한 글자 수와 길이 제한을 안내한다", () => {
  mockSessionState = { data: null, status: "unauthenticated" };
  const client = new QueryClient();
  render(<CommentsLayout />, {
    wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  const field = screen.getByRole("textbox", { name: "내용" });
  expect(field).toHaveAccessibleDescription("10~300자 · 0/300");
  fireEvent.change(field, { target: { value: "안녕하세요" } });
  expect(field).toHaveAccessibleDescription("10~300자 · 5/300");
  expect(screen.getByRole("button", { name: "방명록 남기기" })).toBeInTheDocument();
});
