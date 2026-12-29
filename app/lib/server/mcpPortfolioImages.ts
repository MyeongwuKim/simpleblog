import type { PortfolioProjectRecord } from "@prisma/client";
import { MAX_PORTFOLIO_FRAMES, MAX_PORTFOLIO_IMAGE_BYTES, PortfolioValidationError } from "@/app/portfolio/_lib/projectInput";
import { fail, object, str, validateKeys } from "./mcpPostInputs";
import { detectImageType, uploadPortfolioImage } from "./portfolioUpload";

type Media = Pick<PortfolioProjectRecord, "poster" | "frames">;

/** ChatGPT 임시 링크에서만 읽는다. 리디렉션은 따르지 않고 길이 헤더가 없어도 수신량을 제한한다. */
async function downloadImage(value: unknown) {
  const file = object(value);
  validateKeys(file, ["download_url", "file_id", "file_name", "mime_type"]);
  str(file.file_id, "파일 ID", 512);
  if (file.file_name !== undefined) str(file.file_name, "파일 이름", 512);
  const raw = str(file.download_url, "파일 주소", 16384);
  const url = URL.canParse(raw) ? new URL(raw) : null;
  if (!url || url.protocol !== "https:" || url.username || url.password || url.port ||
      !(url.hostname === "files.openai.com" || url.hostname.endsWith(".oaiusercontent.com") ||
        (url.hostname === "chatgpt.com" && url.pathname === "/backend-api/estuary/content"))) {
    return fail("ChatGPT에 첨부한 이미지 파일만 사용할 수 있습니다.");
  }
  const response = await fetch(url, { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (response.status !== 200 || !response.body) return fail("첨부 이미지를 다시 전달해주세요.");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    if (Number(response.headers.get("content-length")) > MAX_PORTFOLIO_IMAGE_BYTES) return fail("이미지는 4MB 이하로 올려주세요.");
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_PORTFOLIO_IMAGE_BYTES) return fail("이미지는 4MB 이하로 올려주세요.");
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  const data = Buffer.concat(chunks);
  const type = detectImageType(data);
  const header = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (!type || [file.mime_type, header].some(mime => mime !== undefined && mime !== "application/octet-stream" && mime !== type)) {
    return fail("파일 형식이 일치하는 JPG, PNG, WebP 이미지를 첨부해주세요.");
  }
  return new File([data], "portfolio." + type.slice(6), { type });
}

/** 도구에 표시한 1부터 시작하는 상세 번호를 현재 배열의 인덱스로 바꾼다. */
function frameIndex(position: unknown, length: number) {
  if (typeof position !== "number" || !Number.isInteger(position) || position < 1 || position > length)
    return fail("상세 이미지 번호를 확인하세요.");
  return position - 1;
}

/** 대상과 개수를 먼저 확인한다. 새 파일은 저장 충돌 시에도 기존 고아 이미지 정리 대상에 남는다. */
export async function uploadImagePatch(args: Record<string, unknown>, current: Media) {
  const frames = [...current.frames];
  if (args.target !== "poster" && args.target !== "frame") return fail("이미지 종류를 선택하세요.");
  if (args.target === "poster" && (args.position !== undefined || args.label !== undefined))
    return fail("대표 이미지에는 번호나 화면 이름을 지정할 수 없습니다.");
  const index = args.position === undefined ? frames.length : frameIndex(args.position, frames.length);
  if (args.target === "frame" && index >= MAX_PORTFOLIO_FRAMES) return fail("상세 화면은 최대 6개입니다.");
  const label = args.label === undefined ? frames[index]?.label ?? `화면 ${index + 1}` : str(args.label, "화면 이름", 80).trim();
  try {
    const src = await uploadPortfolioImage(await downloadImage(args.file));
    if (args.target === "poster") return { poster: src };
    frames[index] = { label, src, galleryPoster: null };
    return { frames };
  } catch (error) {
    if (error instanceof PortfolioValidationError) return fail(error.message);
    throw error;
  }
}

/** 기존 상세 목록 안에서만 변경한다. 순서 변경으로 누락되거나 중복된 이미지가 생기지 않게 한다. */
export function editImagePatch(args: Record<string, unknown>, current: Media) {
  const frames = [...current.frames];
  if (args.action === "reorder") {
    const order = args.order;
    if (args.position !== undefined || !Array.isArray(order) || !order.length ||
        order.length !== frames.length || new Set(order).size !== frames.length)
      return fail("모든 상세 이미지 번호를 한 번씩 지정하세요.");
    return { frames: order.map(position => frames[frameIndex(position, frames.length)]) };
  }
  if (args.order !== undefined || (args.action !== "remove" && args.action !== "promote"))
    return fail("이미지 편집 작업을 확인하세요.");
  const index = frameIndex(args.position, frames.length);
  const [selected] = frames.splice(index, 1);
  if (args.action === "remove") return { frames };
  if (current.poster) frames.splice(index, 0, { label: "이전 대표 이미지", src: current.poster, galleryPoster: null });
  return { poster: selected.src, frames };
}
