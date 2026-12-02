import { db } from "@/app/lib/db";
import { portfolioProjects, type PortfolioProject } from "../projects";
import type { PortfolioProjectRecord } from "@prisma/client";
import type { PortfolioInput } from "./projectInput";

export type ManagedPortfolioProject = PortfolioProject & { isPublished: boolean };

function toProject(record: PortfolioProjectRecord): ManagedPortfolioProject {
  return {
    id: record.id, name: record.name, kind: record.kind === "mobile" ? "mobile" : "web", description: record.description, stack: record.stack, href: record.href,
    isPublished: record.isPublished,
    media: { poster: record.poster, video: record.video ?? undefined, frames: record.frames.map((frame) => ({ label: frame.label, src: frame.src, galleryPoster: frame.galleryPoster ?? undefined })) },
    highlights: record.highlights.map(({ title, description }) => ({ title, description })),
  };
}

/** 기존 정적 프로젝트의 ID를 유지하고 DB에 저장된 수정본이 있으면 우선한다. 비공개 상태도 덮어쓴다. */
export async function getManagedPortfolioProjects(): Promise<ManagedPortfolioProject[]> {
  const persisted = await db.portfolioProjectRecord.findMany({ orderBy: { createdAt: "desc" } });
  const managed = new Map(portfolioProjects.map((project) => [project.id, { ...project, isPublished: true }]));
  for (const record of persisted) managed.set(record.id, toProject(record));
  return [...managed.values()];
}

/** 공개 전시에는 공개 상태의 프로젝트만 전달한다. */
export async function getPublicPortfolioProjects(): Promise<PortfolioProject[]> {
  return (await getManagedPortfolioProjects()).filter((project) => project.isPublished);
}

/** 검증된 폼을 저장한다. 존재하지 않는 임의 수정 ID는 생성하지 않는다. */
export async function savePortfolioProject(id: string, input: PortfolioInput, editing: boolean) {
  if (editing && !portfolioProjects.some((project) => project.id === id) && !(await db.portfolioProjectRecord.findUnique({ where: { id }, select: { id: true } }))) return null;
  const data = { name: input.name, kind: input.kind, description: input.description, stack: input.stack, href: input.href, poster: input.media.poster, video: input.media.video ?? null, frames: input.media.frames, highlights: input.highlights, isPublished: input.isPublished };
  const saved = editing
    ? await db.portfolioProjectRecord.upsert({ where: { id }, create: { id, ...data }, update: data })
    : await db.portfolioProjectRecord.create({ data: { id, ...data } });
  return toProject(saved);
}
