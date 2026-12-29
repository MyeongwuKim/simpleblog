import { apiFailure, apiServerFailure } from "@/app/lib/server/apiResponse";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/authOptions";
import { NextRequest, NextResponse } from "next/server";
import { uploadPortfolioImage } from "@/app/lib/server/portfolioUpload";
import { PortfolioValidationError } from "@/app/portfolio/_lib/projectInput";

/** 로그인한 관리자가 선택한 파일을 검증하고 편집기에서 사용할 이미지 주소를 반환한다. */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return apiFailure(401, "로그인이 필요합니다.");
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return apiFailure(400, "이미지 파일을 선택해주세요.");
    return NextResponse.json({ ok: true, url: await uploadPortfolioImage(file) });
  } catch (error) {
    if (error instanceof PortfolioValidationError) return apiFailure(400, error.message);
    return apiServerFailure("이미지를 업로드하지 못했습니다.", error, 502);
  }
}
