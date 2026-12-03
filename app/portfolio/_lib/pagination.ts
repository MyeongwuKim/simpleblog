import type { PortfolioProject } from "../projects";

/** 공개 전시는 한 번에 여섯 작품을 불러온다. 첫 페이지는 서버, 이후 페이지는 같은 커서 규칙을 사용한다. */
export const PORTFOLIO_PAGE_SIZE = 6;
export const PORTFOLIO_CACHE_TAG = "portfolio:public";
export const PORTFOLIO_QUERY_KEY = ["portfolio", "public"] as const;

export type PortfolioPageData = {
  data: PortfolioProject[];
  nextCursor: string | null;
  total: number;
};
