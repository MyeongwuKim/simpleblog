import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/authOptions";
import { NextRequest, NextResponse } from "next/server";
import { getDeliveryDomain } from "@/app/hooks/useUtil";
import { MAX_DEMO_IMAGE_BYTES, MAX_PORTFOLIO_IMAGE_BYTES } from "@/app/portfolio/_lib/projectInput";

/** 이미지 파일의 바이너리와 형식을 확인해 SVG 등 실행 가능한 콘텐츠를 제외한다. */
function detectImageType(data: Buffer) {
  if (data.length >= 8 && data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (data.length >= 3 && data[0] === 255 && data[1] === 216 && data[2] === 255) return "image/jpeg";
  if (data.length >= 12 && data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

/** 인증 후 이미지 파일을 기존 Cloudflare Images 저장소에 올린다. 데모는 실제 파일을 제한된 이미지 데이터로 보존한다. */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ ok: false, error: "로그인이 필요합니다." }, { status: 401 });
  try {
    const form = await req.formData();
    const file = form.get("file");
    const isDemo = process.env.NEXT_PUBLIC_DEMO === "true";
    const maxSize = isDemo ? MAX_DEMO_IMAGE_BYTES : MAX_PORTFOLIO_IMAGE_BYTES;
    if (!(file instanceof File) || !file.size || file.size > maxSize) return NextResponse.json({ ok: false, error: `이미지는 ${isDemo ? 1 : 4}MB 이하로 업로드해주세요.` }, { status: 400 });
    const data = Buffer.from(await file.arrayBuffer());
    const type = detectImageType(data);
    if (!type || type !== file.type) return NextResponse.json({ ok: false, error: "JPG, PNG, WebP 이미지 파일만 올릴 수 있습니다." }, { status: 400 });
    if (isDemo) return NextResponse.json({ ok: true, url: `data:${type};base64,${data.toString("base64")}` });
    if (!process.env.CF_ACCOUNT || !process.env.CF_TOKEN) throw new Error("이미지 저장소 설정이 없습니다.");
    const body = new FormData();
    body.set("file", file, file.name);
    body.set("requireSignedURLs", "false");
    const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${process.env.CF_ACCOUNT}/images/v1`, {
      method: "POST", headers: { Authorization: `Bearer ${process.env.CF_TOKEN}` }, body, signal: AbortSignal.timeout(30_000),
    });
    const result: { success?: boolean; result?: { id?: string }; errors?: { message?: string }[] } = await response.json();
    if (!response.ok || !result.success || !result.result?.id) throw new Error(result.errors?.[0]?.message ?? "이미지 업로드 실패");
    return NextResponse.json({ ok: true, url: getDeliveryDomain(result.result.id, "public") });
  } catch (error) {
    console.error("포트폴리오 이미지 업로드 실패", error);
    return NextResponse.json({ ok: false, error: "이미지를 업로드하지 못했습니다. 다시 시도해주세요." }, { status: 502 });
  }
}
