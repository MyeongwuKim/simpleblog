import { render, screen } from "@testing-library/react";
import TabButtons from "@/components/ui/buttons/TabButtons";

let mockPathname = "/";

jest.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

beforeAll(() => {
  // React Bits의 애니메이션 측정에 사용하는 브라우저 API를 jsdom에서 대신한다.
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  window.matchMedia = jest.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(), removeListener: jest.fn(),
    addEventListener: jest.fn(), removeEventListener: jest.fn(), dispatchEvent: jest.fn(),
  }));
});

beforeEach(() => { mockPathname = "/"; });

describe("TabButtons Test", () => {
  test("게시글·컬렉션·포트폴리오·방명록에 이동할 수 있는 링크를 표시한다", () => {
    render(<TabButtons />);
    expect(screen.getAllByRole("link")).toHaveLength(4);
    expect(screen.getByRole("link", { name: "게시글" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "컬렉션" })).toHaveAttribute("href", "/collections");
    expect(screen.getByRole("link", { name: "포트폴리오" })).toHaveAttribute("href", "/portfolio");
    expect(screen.getByRole("link", { name: "방명록" })).toHaveAttribute("href", "/comments");
    expect(screen.queryByRole("link", { name: "프로필" })).not.toBeInTheDocument();
  });

  test("현재 포트폴리오 경로에 활성 페이지를 표시한다", () => {
    mockPathname = "/portfolio";
    render(<TabButtons />);
    expect(screen.getByRole("link", { name: "포트폴리오" })).toHaveAttribute("aria-current", "page");
  });

  test("컬렉션 상세에서도 컬렉션 메뉴를 활성화한다", () => {
    mockPathname = "/collections/react";
    render(<TabButtons />);
    expect(screen.getByRole("link", { name: "컬렉션" })).toHaveAttribute("aria-current", "page");
  });
});
