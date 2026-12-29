import { feedback } from "@/app/lib/feedback";
import { apiFailure, apiServerFailure, apiSuccess } from "@/app/lib/server/apiResponse";
import { randomUUID } from "node:crypto";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/authOptions";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { isPortfolioId, parsePortfolioInput, PortfolioValidationError } from "@/app/portfolio/_lib/projectInput";
import { PortfolioConflictError, getPublicPortfolioPage, savePortfolioProject, deletePortfolioProject } from "@/app/portfolio/_lib/projectRepository";
import { PORTFOLIO_CACHE_TAG } from "@/app/portfolio/_lib/pagination";

/** 공개 페이지의 다음 묶음을 SSR 첫 페이지와 동일한 커서 조회로 반환한다. */
export async function GET(req: NextRequest) {
  const cursor = req.nextUrl.searchParams.get("cursor");
  if (cursor !== null && !(process.env.NEXT_PUBLIC_DEMO === "true" ? /^[\w-]{1,100}$/.test(cursor) : isPortfolioId(cursor))) {
    return apiFailure(400, "프로젝트 페이지 정보가 올바르지 않습니다.");
  }
  try {
    return NextResponse.json({ ok: true, ...await getPublicPortfolioPage(cursor) });
  } catch (error) {
    return apiServerFailure("포트폴리오를 불러오지 못했습니다.", error);
  }
}

/** 인증된 작성자만 등록·수정할 수 있다. 공개 페이지는 저장 직후 최신 전시 정보를 조회한다. */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return apiFailure(401, "로그인이 필요합니다.");
  try {
    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new PortfolioValidationError("프로젝트 정보가 올바르지 않습니다.");
    const editing = body.id !== undefined;
    if (editing && !isPortfolioId(body.id)) throw new PortfolioValidationError("프로젝트 ID가 올바르지 않습니다.");
    const input = parsePortfolioInput(body.project, process.env.NEXT_PUBLIC_DEMO === "true");
    const saved = await savePortfolioProject(editing ? body.id : randomUUID(), input, editing, body.expectedUpdatedAt);
    if (!saved) return apiFailure(404, "존재하지 않는 프로젝트입니다.");
    revalidatePath("/portfolio");
    revalidateTag(PORTFOLIO_CACHE_TAG);
    return apiSuccess({ data: saved }, editing ? feedback.portfolioUpdated : feedback.portfolioCreated, editing ? 200 : 201);
  } catch (error) {
    if (error instanceof PortfolioConflictError) return apiFailure(409, "프로젝트가 변경되었거나 삭제되었습니다. 새로고침 후 확인해주세요.");
    if (error instanceof PortfolioValidationError) return apiFailure(400, error.message);
    if (error instanceof SyntaxError) return apiFailure(400, "요청 형식이 올바르지 않습니다.");
    return apiServerFailure("포트폴리오를 저장하지 못했습니다.", error);
  }
}

/** 로그인한 작성자의 명시적인 삭제 요청만 처리하고 관리·공개 목록 캐시를 갱신한다. */
export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return apiFailure(401, "로그인이 필요합니다.");
  const id = req.nextUrl.searchParams.get("id");
  if (!isPortfolioId(id)) return apiFailure(400, "프로젝트 ID가 올바르지 않습니다.");
  if (process.env.NEXT_PUBLIC_DEMO === "true" && id === "simpleblog") return apiFailure(400, "기본 데모 프로젝트는 삭제할 수 없습니다.");
  try {
    if (!await deletePortfolioProject(id)) return apiFailure(404, "존재하지 않는 프로젝트입니다.");
    revalidatePath("/portfolio");
    revalidatePath("/portfolio/manage");
    revalidateTag(PORTFOLIO_CACHE_TAG);
    return apiSuccess({}, feedback.portfolioDeleted);
  } catch (error) {
    return apiServerFailure("포트폴리오를 삭제하지 못했습니다.", error);
  }
}
