import type { PortfolioProject } from "../projects";
import { normalizeRepo, normalizeBranch } from "./githubActivity";

export type PortfolioInput = Omit<PortfolioProject, "id" | "isCompleted" | "githubActivity"> & {
  isPublished: boolean;
  /** 이전 편집기가 진행 상태를 보내지 않으면 저장된 값을 유지한다. */
  isCompleted?: boolean;
  githubRepository?: string | null;
  githubBranch?: string | null;
};
export const MAX_PORTFOLIO_FRAMES = 6;
export const MAX_PORTFOLIO_HIGHLIGHTS = 8;
export const MAX_PORTFOLIO_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_DEMO_IMAGE_BYTES = 1024 * 1024;

export class PortfolioValidationError extends Error {}
const record = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new PortfolioValidationError("프로젝트 정보가 올바르지 않습니다.");
  return value as Record<string, unknown>;
};
function text(value: unknown, label: string, max: number, required = true) {
  if (typeof value !== "string") throw new PortfolioValidationError(`${label}: 입력값이 올바르지 않습니다.`);
  const result = value.trim();
  if (required && !result) throw new PortfolioValidationError(`${label}: 값을 입력해 주세요.`);
  if (result.length > max) throw new PortfolioValidationError(`${label}: 최대 ${max}자까지 입력할 수 있습니다.`);
  return result;
}
function httpsUrl(value: string) {
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password; } catch { return false; }
}
function localAsset(value: string) { return /^\/portfolio\/[\w./-]+$/.test(value) && !value.split("/").includes(".."); }

/** 미디어 주소는 HTTPS와 기존 정적 표지, 데모의 제한된 이미지 데이터만 허용한다. */
function imageUrl(value: unknown, label: string, isDemo: boolean) {
  if (typeof value !== "string" || !value.trim()) throw new PortfolioValidationError(`${label}를 선택해 주세요.`);
  const address = value.trim();
  if (address.length > (isDemo ? Math.ceil(MAX_DEMO_IMAGE_BYTES / 3) * 4 + 50 : 2000)) throw new PortfolioValidationError(`${label}의 용량 또는 주소 길이가 제한을 초과했습니다.`);
  if (httpsUrl(address) || localAsset(address) || (isDemo && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(address))) return address;
  throw new PortfolioValidationError(`${label}: 올바른 이미지를 선택해 주세요.`);
}
function link(value: unknown, label: string) {
  const address = text(value ?? "", label, 2000, false);
  if (!address || httpsUrl(address) || /^\/(?!\/)[^\\\s]*$/.test(address)) return address;
  throw new PortfolioValidationError(`${label}: HTTPS 주소를 입력해 주세요.`);
}

function parseMonth(value: unknown) {
  if (value == null) return null;
  if (typeof value !== "string" || !/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    throw new PortfolioValidationError("프로젝트 기간을 YYYY-MM 형식으로 입력해 주세요.");
  }
  return value;
}

/** 두 필드가 모두 생략되면 이전 편집기의 요청으로 보고, 명시적인 null은 기간 삭제로 처리한다. */
function parsePeriod(input: Record<string, unknown>) {
  if (input.startMonth === undefined && input.endMonth === undefined) return {};
  const startMonth = parseMonth(input.startMonth);
  const endMonth = parseMonth(input.endMonth);
  if (startMonth || endMonth) {
    if (input.isCompleted === undefined) throw new PortfolioValidationError("진행 상태를 선택해 주세요.");
    if (!startMonth) throw new PortfolioValidationError("시작 월을 선택해 주세요.");
    if (input.isCompleted && !endMonth) throw new PortfolioValidationError("종료 월을 선택해 주세요.");
    if (!input.isCompleted && endMonth) throw new PortfolioValidationError("진행 중인 프로젝트에는 종료 월을 입력할 수 없습니다.");
    if (endMonth && endMonth < startMonth) throw new PortfolioValidationError("종료 월은 시작 월보다 빠를 수 없습니다.");
  }
  return { startMonth, endMonth };
}

function parseGithubSettings(input: Record<string,unknown>){
  if(input.githubRepository===undefined)return {};
  if(input.githubRepository===null||input.githubRepository==="")return {githubRepository:null,githubBranch:null};
  const githubRepository=normalizeRepo(input.githubRepository);
  const githubBranch=normalizeBranch(input.githubBranch??"main");
  if(!githubRepository||!githubBranch)throw new PortfolioValidationError("GitHub 저장소와 브랜치를 확인해 주세요. 본인 저장소(MyeongwuKim/저장소)만 연결할 수 있습니다.");
  return {githubRepository,githubBranch};
}

/** Shared validators for the form and text-only MCP updates. */
export function parsePortfolioDescription(value: unknown) {
  return text(value, "프로젝트 소개", 1500);
}
export function parsePortfolioStack(value: unknown) {
  if (!Array.isArray(value) || value.length > 12) throw new PortfolioValidationError("기술 스택은 최대 12개입니다.");
  return [...new Set(value.map((item) => text(item, "기술 스택", 40)))];
}
export function parsePortfolioHighlights(value: unknown): PortfolioInput["highlights"] {
  if (!Array.isArray(value) || value.length > MAX_PORTFOLIO_HIGHLIGHTS) throw new PortfolioValidationError("기능 및 문제 해결 항목은 최대 8개입니다.");
  return value.map((item) => {
      const highlight = record(item);
      const type = highlight.type ?? "feature";
      if (type !== "feature" && type !== "problem") throw new PortfolioValidationError("항목 유형을 선택해 주세요.");
      const problem = type === "problem";
      return {
        type, title: text(highlight.title, problem ? "문제 제목" : "기능 이름", 80),
        description: text(highlight.description, problem ? "문제 발생 배경" : "기능 설명", 500),
        ...(problem ? { solution: text(highlight.solution, "원인 및 해결 방법", 500), result: text(highlight.result ?? "", "해결 결과", 500, false) } : {}),
      };
    });
}

/** 요청 본문을 실제 전시 데이터로 검증·정규화한다. 임의 ID나 실행 가능한 URL은 저장하지 않는다. */
export function parsePortfolioInput(value: unknown, isDemo = false): PortfolioInput {
  const input = record(value);
  const media = record(input.media);
  if (input.kind !== "web" && input.kind !== "mobile") throw new PortfolioValidationError("프로젝트 유형을 선택해 주세요.");
  if (input.isCompleted !== undefined && typeof input.isCompleted !== "boolean") throw new PortfolioValidationError("진행 상태를 선택해 주세요.");
  if (typeof input.isPublished !== "boolean") throw new PortfolioValidationError("공개 여부를 선택해 주세요.");
  if (!Array.isArray(media.frames) || media.frames.length > MAX_PORTFOLIO_FRAMES) throw new PortfolioValidationError("상세 화면은 최대 6개입니다.");
  const video = text(media.video ?? "", "미리보기 영상 주소", 2000, false);
  if (video && !httpsUrl(video) && !localAsset(video)) throw new PortfolioValidationError("영상은 HTTPS 주소를 입력해 주세요.");
  return {
    name: text(input.name, "프로젝트 이름", 80), kind: input.kind,
    isCompleted: input.isCompleted,
    ...parsePeriod(input),
    ...parseGithubSettings(input),
    description: parsePortfolioDescription(input.description),
    stack: parsePortfolioStack(input.stack),
    href: link(input.href, "서비스 주소"), isPublished: input.isPublished,
    media: { poster: imageUrl(media.poster, "대표 이미지", isDemo), ...(video ? { video } : {}), frames: media.frames.map((item) => {
      const frame = record(item);
      return { label: text(frame.label, "화면 이름", 80), src: imageUrl(frame.src, "상세 이미지", isDemo), ...(frame.galleryPoster ? { galleryPoster: imageUrl(frame.galleryPoster, "갤러리 이미지", isDemo) } : {}) };
    }) },
    highlights: parsePortfolioHighlights(input.highlights),
  };
}

/** 저장된 프로젝트 ID 형식만 허용한다. 정적 북마크블로그 ID는 처음 수정할 때 그대로 사용한다. */
export function isPortfolioId(id: unknown): id is string {
  return typeof id === "string" && (id === "simpleblog" || /^[a-f0-9-]{36}$/i.test(id));
}

