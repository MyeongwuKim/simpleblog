import { db } from "@/app/lib/db";
import { portfolioProjects, type PortfolioProject } from "../projects";
import { Prisma, type PortfolioProjectRecord } from "@prisma/client";
import { PortfolioValidationError, type PortfolioInput } from "./projectInput";
import { CLOUDFLARE_IMAGE_DELIVERY_BASE } from "@/app/hooks/useUtil";
import { unstable_cache } from "next/cache";
import { PORTFOLIO_CACHE_TAG, PORTFOLIO_PAGE_SIZE, type PortfolioPageData } from "./pagination";
import { activityKey, type GithubActivity } from "./githubActivity";

export class PortfolioConflictError extends Error {}
export type ManagedPortfolioProject = PortfolioProject & { updatedAt?: string; isPublished: boolean; githubRepository?: string | null; githubBranch?: string | null };
export type ManagedPortfolioSummary = Pick<ManagedPortfolioProject, "id" | "name" | "description" | "startMonth" | "endMonth" | "isCompleted" | "isPublished"> & { poster: string };

function toProject(record: PortfolioProjectRecord): ManagedPortfolioProject {
  return {
    id: record.id, name: record.name, kind: record.kind === "mobile" ? "mobile" : "web", description: record.description, stack: record.stack, href: record.href,
    isCompleted: record.isCompleted ?? true, isPublished: record.isPublished,
    githubRepository: record.githubRepository ?? null, githubBranch: record.githubBranch ?? null,
    startMonth: record.startMonth, endMonth: record.endMonth,
    media: { poster: record.poster, video: record.video ?? undefined, frames: record.frames.map((frame) => ({ label: frame.label, src: frame.src, galleryPoster: frame.galleryPoster ?? undefined })) },
    highlights: record.highlights.map(({ title, description, type, solution, result }) => ({
      title, description, type: type === "problem" ? "problem" : "feature",
      ...(type === "problem" ? { solution: solution ?? undefined, result: result ?? undefined } : {}),
    })),
  };
}

async function publicProjects(records:PortfolioProjectRecord[]):Promise<PortfolioProject[]>{
  const ids=[...new Set(records.flatMap(r=>r.githubRepository&&r.githubBranch?[activityKey(r.githubRepository,r.githubBranch)]:[]))];
  const activities=ids.length?await db.portfolioGithubActivity.findMany({where:{id:{in:ids}}}):[];
  const byId=new Map(activities.map(a=>[a.id,a.data as unknown as GithubActivity]));
  return records.map(r=>{
    const {githubRepository,githubBranch,...project}=toProject(r);
    const githubActivity=githubRepository&&githubBranch?byId.get(activityKey(githubRepository,githubBranch)):undefined;
    return {...project,...(githubActivity?{githubActivity}:{})};
  });
}

/** 예시 프로젝트는 데모 환경에서만 표시한다. 운영 화면은 DB에 저장된 프로젝트만 조회한다. */
function getDemoProjects() {
  return process.env.NEXT_PUBLIC_DEMO === "true" ? portfolioProjects : [];
}

/** 데모 예시와 저장본을 합치되 동일 ID의 DB 수정본과 공개 상태를 우선한다. */
export async function getManagedPortfolioProjects(): Promise<ManagedPortfolioProject[]> {
  const persisted = await db.portfolioProjectRecord.findMany({ orderBy: { createdAt: "desc" } });
  const managed = new Map(getDemoProjects().map((project) => [project.id, { ...project, isPublished: true }]));
  for (const record of persisted) managed.set(record.id, toProject(record));
  return [...managed.values()];
}

/** 수정 화면에서는 공개 여부와 관계없이 선택한 ID 한 건만 조회한다. 데모의 정적 프로젝트는 저장본이 없을 때만 사용한다. */
export async function getManagedPortfolioProject(id: string): Promise<ManagedPortfolioProject | null> {
  const record = await db.portfolioProjectRecord.findUnique({ where: { id } });
  if (record) return { ...toProject(record), updatedAt: record.updatedAt.toISOString() };
  const demo = getDemoProjects().find((project) => project.id === id);
  return demo ? { ...demo, isPublished: true } : null;
}

/** 관리 목록에서는 카드 표시용 필드만 조회해 상세 프레임·기능 설명을 수정 진입 전까지 읽지 않는다. */
export async function getManagedPortfolioSummaries(): Promise<ManagedPortfolioSummary[]> {
  const persisted = await db.portfolioProjectRecord.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, description: true, poster: true, startMonth: true, endMonth: true, isCompleted: true, isPublished: true },
  });
  const summaries = new Map<string, ManagedPortfolioSummary>(getDemoProjects().map(
    ({ id, name, description, media, startMonth, endMonth, isCompleted }) =>
      [id, { id, name, description, poster: media.poster, startMonth, endMonth, isCompleted, isPublished: true }]
  ));
  for (const record of persisted) summaries.set(record.id, { ...record, isCompleted: record.isCompleted ?? true });
  return [...summaries.values()];
}

/** 운영 공개 목록은 공개 레코드만 최신순으로 조회한다. 한 건을 더 조회해 다음 커서 존재 여부를 판단하며, 페이지와 개수를 5분 캐시한다. */
const getCachedPublicPortfolioPage = unstable_cache(async (cursor: string | null): Promise<PortfolioPageData> => {
  const where = { isPublished: true };
  const [records, total] = await Promise.all([
    db.portfolioProjectRecord.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}), take: PORTFOLIO_PAGE_SIZE + 1 }),
    db.portfolioProjectRecord.count({ where }),
  ]);
  const data = await publicProjects(records.slice(0, PORTFOLIO_PAGE_SIZE));
  return { data, total, nextCursor: records.length > PORTFOLIO_PAGE_SIZE ? data[data.length - 1].id : null };
}, ["portfolio-page:v3"], { revalidate: 300, tags: [PORTFOLIO_CACHE_TAG] });

/** 공개 첫 페이지 및 다음 커서의 묶음을 반환한다. 로컬 데모에서만 정적 예시와 저장본을 병합한다. */
export async function getPublicPortfolioPage(cursor: string | null = null): Promise<PortfolioPageData> {
  if (process.env.NEXT_PUBLIC_DEMO !== "true") return getCachedPublicPortfolioPage(cursor);
  const projects = (await getManagedPortfolioProjects()).filter((project) => project.isPublished);
  const start = cursor ? projects.findIndex((project) => project.id === cursor) + 1 : 0;
  if (cursor && start === 0) return { data: [], total: projects.length, nextCursor: null };
  const data = projects.slice(start, start + PORTFOLIO_PAGE_SIZE);
  return { data, total: projects.length, nextCursor: start + data.length < projects.length ? data[data.length - 1].id : null };
}

/** 아직 불러오지 않은 프로젝트의 상세 URL로 직접 접근했을 때 공개 상태인 한 건만 조회한다. */
const getCachedPublicPortfolioProject = unstable_cache(async (id: string): Promise<PortfolioProject | null> => {
  const record = await db.portfolioProjectRecord.findUnique({ where: { id } });
  return record?.isPublished ? (await publicProjects([record]))[0] : null;
}, ["portfolio-detail:v3"], { revalidate: 300, tags: [PORTFOLIO_CACHE_TAG] });

export async function getPublicPortfolioProject(id: string): Promise<PortfolioProject | null> {
  if (process.env.NEXT_PUBLIC_DEMO !== "true") return getCachedPublicPortfolioProject(id);
  return (await getManagedPortfolioProjects()).find((project) => project.id === id && project.isPublished) ?? null;
}

/** 공급받은 대표·상세 이미지 주소를 한 프로젝트 안에서 보관한다. 운영 신규 이미지는 Cloudflare 저장소에서만 받는다. 기존 주소는 수정 시 그대로 유지할 수 있다. */
function validateHostedMedia(input: PortfolioInput, existing: PortfolioProjectRecord | null) {
  if (process.env.NEXT_PUBLIC_DEMO === "true") return [];
  const added = new Set<string>();
  const retained = new Set(existing ? [existing.poster, ...existing.frames.flatMap((frame) => [frame.src, frame.galleryPoster])] : []);
  const addresses = [input.media.poster, ...input.media.frames.flatMap((frame) => [frame.src, ...(frame.galleryPoster ? [frame.galleryPoster] : [])])];
  const prefix = `${CLOUDFLARE_IMAGE_DELIVERY_BASE}/`;
  for (const address of addresses) {
    if (retained.has(address)) continue;
    if (!address.startsWith(prefix) || !/^[a-f0-9-]{36}\/public$/i.test(address.slice(prefix.length))) {
      throw new PortfolioValidationError("포트폴리오 이미지는 파일로 업로드해주세요.");
    }
    added.add(address.slice(prefix.length, -"/public".length));
  }
  return [...added];
}

/** 기간을 생략한 이전 편집기에서 상태만 바꾸면 새 상태와 맞지 않는 기간 정보만 지운다. */
function periodForSave(input: PortfolioInput, existing: PortfolioProjectRecord | null) {
  if (input.startMonth !== undefined) return { startMonth: input.startMonth, endMonth: input.endMonth };
  if (input.isCompleted === false) return { endMonth: null };
  if (input.isCompleted && existing?.startMonth && !existing.endMonth) return { startMonth: null };
  return {};
}

/** 검증된 폼을 저장한다. 존재하지 않는 임의 수정 ID는 생성하지 않는다. */
export async function savePortfolioProject(id: string, input: PortfolioInput, editing: boolean, expectedUpdatedAt?: string) {
  const demoProject = editing && getDemoProjects().some((project) => project.id === id);
  const existing = editing ? await db.portfolioProjectRecord.findUnique({ where: { id } }) : null;
  if (editing && !demoProject && !existing) return null;
  if (existing && expectedUpdatedAt !== undefined && existing.updatedAt.toISOString() !== expectedUpdatedAt)
    throw new PortfolioConflictError();
  const added = validateHostedMedia(input, existing);
  const data = {
    name: input.name, kind: input.kind, description: input.description, stack: input.stack, href: input.href,
    poster: input.media.poster, video: input.media.video ?? null, frames: input.media.frames, highlights: input.highlights,
    isPublished: input.isPublished,
    ...(input.githubRepository!==undefined?{githubRepository:input.githubRepository,githubBranch:input.githubBranch??null}:{}),
    ...periodForSave(input, existing),
    ...(input.isCompleted !== undefined ? { isCompleted: input.isCompleted } : {}),
  };
  try {
    // 정적 데모만 처음 수정할 때 생성하며, 실제 프로젝트의 수정은 삭제된 레코드를 되살리지 않는다.
    const save = (tx: Prisma.TransactionClient) => demoProject
      ? tx.portfolioProjectRecord.upsert({ where: { id }, create: { id, ...data }, update: data })
      : existing
        ? tx.portfolioProjectRecord.update({ where: { id, updatedAt: existing.updatedAt }, data: {
            ...data, updatedAt: new Date(Math.max(Date.now(), existing.updatedAt.getTime() + 1)),
          } })
        : tx.portfolioProjectRecord.create({ data: { id, ...data } });
    // 정리 작업과 같은 행을 갱신해 새 연결과 삭제 대기 전환이 동시에 성공하지 않게 한다.
    const saved = added.length ? await db.$transaction(async tx => {
      const available = await tx.image.updateMany({
        where: { imageId: { in: added }, OR: [
          { cleanupPending: false }, { cleanupPending: null }, { cleanupPending: { isSet: false } },
        ] },
        data: { cleanupPending: false },
      });
      if (available.count !== added.length) throw new PortfolioValidationError("만료된 이미지를 다시 업로드해주세요.");
      return save(tx);
    }) : await save(db);
    return toProject(saved);
  } catch (error) {
    if (editing && error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      if (expectedUpdatedAt !== undefined) throw new PortfolioConflictError();
      return null;
    }
    throw error;
  }
}

/** 등록된 프로젝트 한 건만 삭제한다. 공유될 수 있는 이미지 저장소의 파일은 건드리지 않는다. */
export async function deletePortfolioProject(id: string) {
  const result = await db.portfolioProjectRecord.deleteMany({ where: { id } });
  return result.count === 1;
}
