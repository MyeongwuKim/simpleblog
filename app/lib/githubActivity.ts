export type GitHubContributionLevel = 0 | 1 | 2 | 3 | 4;

/** 공개 기여도 달력에서 날짜별 활동 횟수와 GitHub가 계산한 색상 단계를 함께 전달한다. */
export interface GitHubContributionDay {
  date: string;
  count: number;
  level: GitHubContributionLevel;
}

export interface GitHubActivityData {
  username: string;
  days: GitHubContributionDay[];
  total: number;
  activeDays: number;
}

/** 프로필에 저장된 GitHub 링크에서 사용자 ID만 추출한다. 다른 호스트나 예약 경로는 기여도 조회에 사용하지 않는다. */
export function getGitHubUsername(link?: string | null): string | null {
  if (!link?.trim()) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(link.trim()) ? link.trim() : `https://${link.trim()}`);
    if (url.hostname !== "github.com" || url.username || url.password || url.port) return null;
    const username = url.pathname.split("/").filter(Boolean)[0];
    if (!username || !/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(username)) return null;
    if (["settings", "orgs", "topics", "marketplace", "login", "join", "explore", "search"].includes(username.toLowerCase())) return null;
    return username;
  } catch { return null; }
}
