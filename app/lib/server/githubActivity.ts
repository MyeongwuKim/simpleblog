import { unstable_cache } from "next/cache";
import type { GitHubActivityData, GitHubContributionDay, GitHubContributionLevel } from "../githubActivity";

const DAY_MS = 86_400_000;
const DAYS = 365;

function attributes(tag: string) {
  return Object.fromEntries(Array.from(tag.matchAll(/([\w:-]+)="([^"]*)"/g), ([, key, value]) => [key, value]));
}

/** GitHub 공개 달력의 날짜 셀과 연결된 툴팁을 읽는다. 횟수나 날짜를 확인할 수 없으면 임의 값을 만들지 않고 실패한다. */
export function parseGitHubActivity(html: string, username: string): GitHubActivityData {
  const counts = new Map<string, number>();
  for (const match of html.matchAll(/<tool-tip\b([^>]*)>([^<]*)<\/tool-tip>/g)) {
    const target = attributes(match[1]).for;
    const count = match[2].trim().match(/^(No|\d[\d,]*) contributions? on\b/i)?.[1];
    if (!target?.startsWith("contribution-day-component-") || !count) continue;
    const number = count.toLowerCase() === "no" ? 0 : Number(count.replaceAll(",", ""));
    if (Number.isSafeInteger(number) && number >= 0) counts.set(target, number);
  }

  const days = new Map<string, GitHubContributionDay>();
  for (const match of html.matchAll(/<td\b[^>]*\bdata-date="[^" ]+"[^>]*>/g)) {
    const { id, "data-date": date, "data-level": level } = attributes(match[0]);
    const count = counts.get(id);
    const dayTime = Date.parse(`${date}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(dayTime) || new Date(dayTime).toISOString().slice(0, 10) !== date || !/^[0-4]$/.test(level) || count === undefined) continue;
    days.set(date, { date, count, level: Number(level) as GitHubContributionLevel });
  }

  // 첫 주의 여분 날짜를 제외하고 최근 365일만 표시하며, 누락된 날짜를 0회로 오인하지 않는다.
  const recent = [...days.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-DAYS);
  if (recent.length !== DAYS || recent.some((day, index) => index > 0 && Date.parse(day.date) - Date.parse(recent[index - 1].date) !== DAY_MS)) {
    throw new Error("GitHub 기여도 달력을 확인하지 못했습니다.");
  }
  return { username, days: recent, total: recent.reduce((sum, day) => sum + day.count, 0), activeDays: recent.filter((day) => day.count > 0).length };
}

/** 공개 프로필의 달력 HTML만 읽고 정규화된 날짜별 데이터를 한 시간 동안 저장한다. 원본 HTML은 브라우저에 전달하지 않는다. */
export const getGitHubActivity = unstable_cache(async (username: string): Promise<GitHubActivityData> => {
  const response = await fetch(`https://github.com/users/${encodeURIComponent(username)}/contributions`, {
    headers: { Accept: "text/html", "Accept-Language": "en-US,en;q=0.9" },
    signal: AbortSignal.timeout(5000),
    cache: "no-store",
    redirect: "error",
  });
  if (!response.ok) throw new Error(`GitHub 기여도 조회 실패 (${response.status})`);
  return parseGitHubActivity(await response.text(), username);
}, ["github-public-activity:v1"], { revalidate: 3600 });
