import { uploadPortfolioDrafts } from "@/app/portfolio/_lib/portfolioMediaDraft";
import { uploadPortfolioImage } from "@/app/portfolio/_lib/uploadPortfolioImage";

jest.mock("@/app/portfolio/_lib/uploadPortfolioImage", () => ({ uploadPortfolioImage: jest.fn() }));
const upload = jest.mocked(uploadPortfolioImage);
const file = (label: string) => new File([label], `${label}.webp`, { type: "image/webp" });
const cover = file("cover");
const first = file("first");
const second = file("second");

beforeEach(() => upload.mockReset());

test("두 장씩 병렬 업로드해도 화면 순서와 변경하지 않은 이미지는 유지한다", async () => {
  const resolve: Array<(value: string) => void> = [];
  upload.mockImplementation(() => new Promise<string>((done) => resolve.push(done)));
  const old = { label: "기존", url: "/portfolio/old.webp", galleryPoster: "/portfolio/old-gallery.webp" };
  const progress = jest.fn();
  const pending = uploadPortfolioDrafts({ poster: { url: "", file: cover }, frames: [{ label: "첫 번째", url: "", file: first }, old, { label: "두 번째", url: "", file: second }] }, progress);
  expect(upload.mock.calls.map(([value]) => value)).toEqual([cover, first]);
  resolve[1]("/portfolio/first.webp");
  resolve[0]("/portfolio/cover.webp");
  await Promise.resolve(); await Promise.resolve();
  expect(upload.mock.calls.map(([value]) => value)).toEqual([cover, first, second]);
  resolve[2]("/portfolio/second.webp");
  expect(await pending).toEqual({ poster: { url: "/portfolio/cover.webp" }, frames: [{ label: "첫 번째", url: "/portfolio/first.webp" }, old, { label: "두 번째", url: "/portfolio/second.webp" }] });
  expect(progress).toHaveBeenCalledTimes(2);
});

test("같은 묶음 중 하나가 실패해도 성공한 주소를 유지해 재시도 시 중복 업로드하지 않는다", async () => {
  upload.mockRejectedValueOnce(new Error("upload failed")).mockResolvedValueOnce("/portfolio/first.webp");
  const progress = jest.fn();
  await expect(uploadPortfolioDrafts({ poster: { url: "", file: cover }, frames: [{ label: "첫 번째", url: "", file: first }] }, progress)).rejects.toThrow("upload failed");
  const drafts = progress.mock.calls[0][0];
  expect(drafts.poster).toEqual({ url: "", file: cover });
  expect(drafts.frames).toEqual([{ label: "첫 번째", url: "/portfolio/first.webp" }]);
  upload.mockClear();
  upload.mockResolvedValueOnce("/portfolio/cover.webp");
  await uploadPortfolioDrafts(drafts, progress);
  expect(upload).toHaveBeenCalledTimes(1);
  expect(upload).toHaveBeenCalledWith(cover);
});

test("업로드 후 프리뷰 정렬용 식별자와 현재 배열 순서를 보존한다", async () => {
  upload.mockResolvedValueOnce("/portfolio/second.webp").mockResolvedValueOnce("/portfolio/first.webp");
  const result = await uploadPortfolioDrafts({ poster: { url: "/portfolio/cover.webp" }, frames: [{ draftId: "frame-2", label: "두 번째", url: "", file: second }, { draftId: "frame-1", label: "첫 번째", url: "", file: first }] }, jest.fn());
  expect(result.frames.map(({ draftId, url }) => ({ draftId, url }))).toEqual([{ draftId: "frame-2", url: "/portfolio/second.webp" }, { draftId: "frame-1", url: "/portfolio/first.webp" }]);
});
