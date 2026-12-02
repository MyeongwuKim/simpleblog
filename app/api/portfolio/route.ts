import { randomUUID } from "node:crypto";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/authOptions";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isPortfolioId, parsePortfolioInput, PortfolioValidationError } from "@/app/portfolio/_lib/projectInput";
import { savePortfolioProject } from "@/app/portfolio/_lib/projectRepository";

/** 인증된 작성자만 등록·수정할 수 있다. 공개 페이지는 저장 직후 최신 전시 정보를 조회한다. */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ ok: false, error: "로그인이 필요합니다." }, { status: 401 });
  try {
    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new PortfolioValidationError("프로젝트 정보가 올바르지 않습니다.");
    const editing = body.id !== undefined;
    if (editing && !isPortfolioId(body.id)) throw new PortfolioValidationError("프로젝트 ID가 올바르지 않습니다.");
    const input = parsePortfolioInput(body.project, process.env.NEXT_PUBLIC_DEMO === "true");
    const saved = await savePortfolioProject(editing ? body.id : randomUUID(), input, editing);
    if (!saved) return NextResponse.json({ ok: false, error: "존재하지 않는 프로젝트입니다." }, { status: 404 });
    revalidatePath("/portfolio");
    return NextResponse.json({ ok: true, data: saved }, { status: editing ? 200 : 201 });
  } catch (error) {
    if (error instanceof PortfolioValidationError || error instanceof SyntaxError) return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
    console.error("포트폴리오 저장 실패", error);
    return NextResponse.json({ ok: false, error: "프로젝트를 저장하지 못했습니다. 다시 시도해주세요." }, { status: 500 });
  }
}
