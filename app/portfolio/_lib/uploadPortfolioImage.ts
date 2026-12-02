import { MAX_DEMO_IMAGE_BYTES, MAX_PORTFOLIO_IMAGE_BYTES } from "./projectInput";

/** 서버 요청 용량을 초과하는 사진은 실제 픽셀을 유지한 WebP로 축소해 업로드한다. */
async function prepareFile(file: File) {
  const max = process.env.NEXT_PUBLIC_DEMO === "true" ? MAX_DEMO_IMAGE_BYTES : MAX_PORTFOLIO_IMAGE_BYTES;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("JPG, PNG, WebP 이미지를 선택해주세요.");
  if (file.size <= max) return file;
  if (file.size > 12 * 1024 * 1024) throw new Error("12MB 이하 이미지로 선택해주세요.");
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("이미지를 변환하지 못했습니다.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", .72));
    if (!blob || blob.size > max) throw new Error("이미지 용량이 너무 큽니다. 더 작은 이미지를 선택해주세요.");
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.webp`, { type: "image/webp" });
  } finally { bitmap.close(); }
}

/** 선택한 파일을 포트폴리오 전용 인증 API로 보내고 표시할 이미지 주소를 받는다. */
export async function uploadPortfolioImage(file: File) {
  const form = new FormData(); form.set("file", await prepareFile(file));
  const response = await fetch("/api/portfolio/upload", { method: "POST", body: form });
  const result: { ok?: boolean; url?: string; error?: string } = await response.json();
  if (!response.ok || !result.ok || !result.url) throw new Error(result.error || "이미지 업로드에 실패했습니다.");
  return result.url;
}
