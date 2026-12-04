/** @jest-environment node */
import { getGitHubUsername } from "@/app/lib/githubActivity";
import { parseGitHubActivity } from "@/app/lib/server/githubActivity";

jest.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));

function calendarHtml(size = 369, missingTooltip = -1) {
  const start = Date.UTC(2025, 11, 1);
  return Array.from({ length: size }, (_, index) => {
    const date = new Date(start + index * 86_400_000).toISOString().slice(0, 10);
    const id = `contribution-day-component-0-${index}`;
    const count = index === size - 1 ? 1234 : index % 2;
    return `<td id="${id}" data-level="${count ? 1 : 0}" data-date="${date}"></td>${index === missingTooltip ? "" : `<tool-tip for="${id}">${count === 0 ? "No contributions" : count === 1 ? "1 contribution" : "1,234 contributions"} on December 1st.</tool-tip>`}`;
  }).join("");
}

test("GitHub 프로필 주소의 사용자 이름만 사용한다", () => {
  expect(getGitHubUsername("https://github.com/MyeongwuKim")).toBe("MyeongwuKim");
  expect(getGitHubUsername("github.com/MyeongwuKim/")).toBe("MyeongwuKim");
  expect(getGitHubUsername("https://github.com.example.org/MyeongwuKim")).toBeNull();
  expect(getGitHubUsername("https://github.com@evil.example/MyeongwuKim")).toBeNull();
  expect(getGitHubUsername("https://github.com/settings")).toBeNull();
  expect(getGitHubUsername(null)).toBeNull();
});

test("공개 달력을 날짜 순서대로 정리하고 최근 365일의 실제 합계를 계산한다", () => {
  const result = parseGitHubActivity(calendarHtml(), "MyeongwuKim");
  expect(result.days).toHaveLength(365);
  expect(result.days[0].date).toBe("2025-12-05");
  expect(result.days.at(-1)?.count).toBe(1234);
  expect(result.total).toBe(1234 + 182);
  expect(result.activeDays).toBe(183);
});

test("실제 값이 유실된 달력에는 활동 0회를 만들어 넣지 않는다", () => {
  expect(() => parseGitHubActivity(calendarHtml(365, 200), "MyeongwuKim")).toThrow();
  expect(() => parseGitHubActivity("<html>not a calendar</html>", "MyeongwuKim")).toThrow();
});
