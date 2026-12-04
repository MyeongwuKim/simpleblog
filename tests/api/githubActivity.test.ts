/** @jest-environment node */
import { GET } from "@/app/api/github/activity/route";

const mockProfile = jest.fn();
const mockActivity = jest.fn();
jest.mock("@/app/lib/db", () => ({ db: { profile: { findFirst: (...args: unknown[]) => mockProfile(...args) } } }));
jest.mock("@/app/lib/server/githubActivity", () => ({ getGitHubActivity: (...args: unknown[]) => mockActivity(...args) }));

beforeEach(() => jest.clearAllMocks());

test("저장된 작성자 GitHub 프로필의 활동만 반환한다", async () => {
  mockProfile.mockResolvedValue({ github: "github.com/MyeongwuKim" });
  mockActivity.mockResolvedValue({ username: "MyeongwuKim", days: [], total: 0, activeDays: 0 });
  const response = await GET();
  expect(response.status).toBe(200);
  expect(mockProfile).toHaveBeenCalledWith({ select: { github: true } });
  expect(mockActivity).toHaveBeenCalledWith("MyeongwuKim");
});

test("GitHub 주소가 없으면 외부 요청을 보내지 않고, 외부 실패는 503으로 처리한다", async () => {
  mockProfile.mockResolvedValueOnce({ github: "https://example.org/user" });
  expect((await GET()).status).toBe(404);
  expect(mockActivity).not.toHaveBeenCalled();
  mockProfile.mockResolvedValueOnce({ github: "https://github.com/MyeongwuKim" });
  mockActivity.mockRejectedValueOnce(new Error("unavailable"));
  expect((await GET()).status).toBe(503);
});
