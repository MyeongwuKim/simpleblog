import type { PortfolioProjectRecord } from "@prisma/client";
import { MAX_PORTFOLIO_FRAMES, MAX_PORTFOLIO_IMAGE_BYTES, PortfolioValidationError } from "@/app/portfolio/_lib/projectInput";
import { fail, object, str, validateKeys } from "./mcpPostInputs";
import { detectImageType, uploadPortfolioImage } from "./portfolioUpload";

type Media = Pick<PortfolioProjectRecord, "poster" | "frames">;

const fileFields = ["download_url", "file_id", "file_name", "mime_type"];

/** 첨부 값은 출력하지 않고 null과 배열도 일반 객체와 구분한다. */
function fieldType(value: unknown) {
  return value === null ? "null" : Array.isArray(value) ? "array" : typeof value;
}

/** 권한과 프로젝트 검사를 통과한 요청의 파일 구조만 남긴다. 임의 필드명도 민감할 수 있어 개수로 대체한다. */
function logAttachment(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    console.info("[mcp.portfolio.attachment]", { file: fieldType(value), hostname: null });
    return;
  }
  const input = object(value);
  const keys = Object.keys(input);
  const fields = keys.filter(key => fileFields.includes(key));
  const file = Object.fromEntries(fields.map(key => [key, fieldType(input[key])]));
  const unknownFields = keys.length - fields.length;
  const raw = input.download_url;
  // 파일 ID도 URI 형식일 수 있으므로 HTTP(S) 주소에서만 호스트를 추출한다.
  const host = typeof raw === "string" && raw.length <= 16384 && /^https?:\/\//i.test(raw) && URL.canParse(raw)
    ? new URL(raw).hostname : null;
  // 호스트 자리에 파일 ID나 임의 문자열을 넣은 요청은 로그에서 제외한다.
  const hostname = host && host.includes(".") && host.length <= 253 && /^[a-z0-9.-]+$/i.test(host) &&
    !(typeof input.file_id === "string" && host.split(".").includes(input.file_id.toLowerCase())) ? host : null;
  console.info("[mcp.portfolio.attachment]", {
    file: unknownFields ? { ...file, unknownFields } : file, hostname,
  });
}

/** 경로나 파일 ID만으로는 원격 서버가 첨부 파일에 접근할 수 없다. */
function unresolvedAttachment(): never {
  return fail("[ATTACHMENT_UNRESOLVED] ChatGPT가 첨부 파일의 임시 다운로드 URL과 ID를 전달하지 않았습니다. 경로나 ID로 재시도하지 말고 SimpleBlog 도구를 새로고침한 뒤 이미지를 다시 첨부해주세요.");
}

// 운영 첨부 요청에서 확인한 스토리지 계정만 허용한다. Azure 계정 접두사는 신뢰 기준이 아니다.
const chatGptBlobHost = "oaisdmntprnznorth.blob.core.windows.net";

/** 컨테이너 안의 단일 파일을 읽는 SAS 주소인지 검사한다. 서명과 만료 여부는 Azure가 검증한다. */
function isReadOnlyBlobUrl(url: URL) {
  if (url.hash) return false;
  const [, container, ...parts] = url.pathname.split("/");
  if (!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(container)) return false;
  // 파일명 안의 인코딩된 경로 구분자도 검사하되 서명된 원본 주소는 변경하지 않는다.
  try {
    const segments = decodeURIComponent(parts.join("/")).split("/");
    if (segments.some(part => !part || part === "." || part === ".." || /[\\\0]/.test(part))) return false;
  } catch {
    return false;
  }

  const query = url.searchParams;
  if (query.has("comp") || query.has("restype")) return false;
  for (const key of ["sv", "se", "sig", "sp", "sr"]) {
    const values = query.getAll(key);
    if (values.length !== 1 || !values[0].trim()) return false;
  }
  return query.get("sr") === "b" && query.get("sp") === "r";
}

/** 파일 선택과 URL 검증 실패를 구분한다. 서명된 경로, 쿼리, 파일 ID는 오류에 포함하지 않는다. */
function attachmentUrl(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return unresolvedAttachment();
  const file = object(value);
  validateKeys(file, fileFields);
  const raw = file.download_url;
  if (typeof file.file_id !== "string" || !file.file_id.trim() || typeof raw !== "string" ||
      !/^https?:\/\//i.test(raw) || raw === file.file_id) return unresolvedAttachment();
  str(file.file_id, "파일 ID", 512);
  if (file.file_name !== undefined) str(file.file_name, "파일 이름", 512);
  str(raw, "파일 주소", 16384);
  const url = URL.canParse(raw) ? new URL(raw) : null;
  if (!url || url.protocol !== "https:" || url.username || url.password || url.port) {
    return fail("[ATTACHMENT_URL_INVALID] 첨부 파일의 안전한 HTTPS 다운로드 주소가 필요합니다.");
  }
  if (url.hostname === chatGptBlobHost) {
    if (!isReadOnlyBlobUrl(url))
      return fail("[ATTACHMENT_BLOB_INVALID] 첨부 파일의 경로 또는 읽기 전용 임시 링크 형식이 올바르지 않습니다. 원본을 다시 첨부해주세요.");
  } else if (!(url.hostname === "files.openai.com" || url.hostname.endsWith(".oaiusercontent.com") ||
        (url.hostname === "chatgpt.com" && url.pathname === "/backend-api/estuary/content"))) {
    return fail("[ATTACHMENT_HOST_BLOCKED] 허용되지 않은 첨부 파일 다운로드 호스트 또는 경로입니다. 전체 링크 대신 호스트명만 관리자에게 알려주세요.");
  }
  return { url, mimeType: file.mime_type };
}

/** ChatGPT 임시 링크에서만 읽는다. 리디렉션은 따르지 않고 길이 헤더가 없어도 수신량을 제한한다. */
async function downloadImage(value: unknown) {
  logAttachment(value);
  const { url, mimeType } = attachmentUrl(value);
  const response = await fetch(url, { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(15000) })
    .catch(() => fail("[ATTACHMENT_FETCH_FAILED] 첨부 파일 다운로드에 실패했습니다. 연결 상태를 확인하고 다시 첨부해주세요."));
  if (response.status !== 200 || !response.body) {
    await response.body?.cancel().catch(() => {});
    return fail(`[ATTACHMENT_FETCH_FAILED] 첨부 파일 다운로드 응답을 확인해주세요(HTTP ${response.status}). 링크가 만료되었다면 이미지를 다시 첨부해주세요.`);
  }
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
  if (!type || [mimeType, header].some(mime => mime !== undefined && mime !== "application/octet-stream" && mime !== type)) {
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
