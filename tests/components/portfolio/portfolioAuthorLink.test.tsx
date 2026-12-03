import { fireEvent, render, screen } from "@testing-library/react";
import PortfolioAuthorLink from "@/app/portfolio/_components/portfolioAuthorLink";

const mockPrefetch = jest.fn();
let mockPending = false;
jest.mock("next/navigation", () => ({ useRouter: () => ({ prefetch: mockPrefetch }) }));
jest.mock("next/link", () => ({ __esModule: true, default: jest.requireActual("next/link").default, useLinkStatus: () => ({ pending: mockPending }) }));

test("관리 목록에서 수정 의도를 보인 프로젝트만 선조회한다", () => {
  render(<><PortfolioAuthorLink href="/portfolio/manage/a" label="A 수정">수정</PortfolioAuthorLink><PortfolioAuthorLink href="/portfolio/manage/b" label="B 수정">수정</PortfolioAuthorLink></>);
  expect(mockPrefetch).not.toHaveBeenCalled();
  fireEvent.pointerEnter(screen.getByRole("link", { name: "B 수정" }));
  expect(mockPrefetch).toHaveBeenCalledTimes(1);
  expect(mockPrefetch).toHaveBeenCalledWith("/portfolio/manage/b");
});

test("서버 응답 대기 중 눌린 링크가 페이지 이동 상태를 표시한다", () => {
  mockPending = true;
  try {
    render(<PortfolioAuthorLink href="/portfolio/manage/new" eager>프로젝트 등록</PortfolioAuthorLink>);
    expect(screen.getByRole("status", { name: "페이지 이동 중" })).toBeInTheDocument();
  } finally { mockPending = false; }
});
