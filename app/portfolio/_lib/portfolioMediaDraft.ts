import { uploadPortfolioImage } from "./uploadPortfolioImage";

export type PortfolioImageDraft = { url: string; file?: File };
export type PortfolioScreenDraft = PortfolioImageDraft & { label: string; galleryPoster?: string; draftId?: string };
type MediaDrafts = { poster: PortfolioImageDraft; frames: PortfolioScreenDraft[] };

/** 수정하지 않은 주소는 그대로 유지하고 새 파일만 두 장씩 병렬 업로드한다.
 * 실패한 묶음에서도 성공한 주소는 폼에 반영해 재시도 시 이미 올린 파일을 다시 전송하지 않는다. */
export async function uploadPortfolioDrafts({ poster, frames }: MediaDrafts, onProgress: (drafts: MediaDrafts) => void): Promise<MediaDrafts> {
  let nextPoster = poster;
  let nextFrames = [...frames];
  const jobs = [
    ...(poster.file ? [{ index: -1, file: poster.file }] : []),
    ...frames.flatMap((frame, index) => frame.file ? [{ index, file: frame.file }] : []),
  ];
  for (let offset = 0; offset < jobs.length; offset += 2) {
    const batch = jobs.slice(offset, offset + 2);
    const results = await Promise.allSettled(batch.map(({ file }) => uploadPortfolioImage(file)));
    results.forEach((result, index) => {
      if (result.status !== "fulfilled") return;
      const target = batch[index].index;
      if (target < 0) nextPoster = { url: result.value };
      else nextFrames = nextFrames.map((frame, i) => i === target ? { ...frame, url: result.value, file: undefined, galleryPoster: undefined } : frame);
    });
    onProgress({ poster: nextPoster, frames: nextFrames });
    const failed = results.find((result): result is PromiseRejectedResult => result.status === "rejected");
    if (failed) throw failed.reason;
  }
  return { poster: nextPoster, frames: nextFrames };
}
