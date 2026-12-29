import { db } from "@/app/lib/db";
import { getDeliveryDomain } from "@/app/hooks/useUtil";
import { MAX_DEMO_IMAGE_BYTES, MAX_PORTFOLIO_IMAGE_BYTES, PortfolioValidationError } from "@/app/portfolio/_lib/projectInput";
import { deleteCloudflareImage } from "./cloudflareImages";

/** 파일 헤더에서 JPG·PNG·WebP의 MIME 형식을 판별하고 그 외에는 null을 반환한다. */
export function detectImageType(data: Buffer) {
  if (data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (data[0] === 255 && data[1] === 216 && data[2] === 255) return "image/jpeg";
  if (data.toString("latin1", 0, 4) === "RIFF" && data.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  return null;
}

/**
 * 관리자와 MCP에서 권한을 확인한 뒤 호출한다. 데모에서는 데이터 URL만 반환한다.
 * 운영에서는 프로젝트 저장이 실패해도 정리할 수 있도록 Cloudflare ID를 먼저 기록한다.
 */
export async function uploadPortfolioImage(file: File): Promise<string> {
  const isDemo = process.env.NEXT_PUBLIC_DEMO === "true";
  const maxSize = isDemo ? MAX_DEMO_IMAGE_BYTES : MAX_PORTFOLIO_IMAGE_BYTES;
  if (!file.size || file.size > maxSize) throw new PortfolioValidationError(`이미지는 ${isDemo ? 1 : 4}MB 이하로 업로드해주세요.`);
  const data = Buffer.from(await file.arrayBuffer());
  const type = detectImageType(data);
  if (!type || type !== file.type) throw new PortfolioValidationError("JPG, PNG, WebP 이미지 파일만 올릴 수 있습니다.");
  if (isDemo) return `data:${type};base64,${data.toString("base64")}`;

  const { CF_ACCOUNT, CF_TOKEN } = process.env;
  if (!CF_ACCOUNT || !CF_TOKEN) throw new Error("이미지 저장소 설정이 없습니다.");
  const body = new FormData();
  body.set("file", file, file.name);
  body.set("requireSignedURLs", "false");
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT}/images/v1`, {
    method: "POST", headers: { Authorization: `Bearer ${CF_TOKEN}` }, body, signal: AbortSignal.timeout(30_000),
  });
  const result: { success?: boolean; result?: { id?: unknown } } = await response.json();
  const imageId = result.result?.id;
  if (!response.ok || result.success !== true || typeof imageId !== "string" ||
      !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(imageId)) {
    throw new Error("Cloudflare 이미지 업로드 결과를 확인하지 못했습니다.");
  }

  try {
    await db.image.create({ data: { imageId, postId: null } });
  } catch (error) {
    // 이미 추적 중인 ID라면 기존 파일을 보호한다. 새 ID만 즉시 회수한다.
    if (!(error instanceof Error && "code" in error && error.code === "P2002")) {
      await deleteCloudflareImage(imageId).catch((cleanupError) => {
        console.error("포트폴리오 업로드 정리 실패", imageId, cleanupError);
      });
    }
    throw error;
  }
  return getDeliveryDomain(imageId, "public");
}
