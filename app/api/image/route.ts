import { apiFailure, apiServerFailure } from "@/app/lib/server/apiResponse";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/app/lib/db";

export const POST = async (req: NextRequest) => {
  try {
    const thumb = req.nextUrl.searchParams.get("thumb") ?? undefined;

    const body = await req.json();
    const { imageId, postId, height, width } = body as {
      imageId: string;
      postId?: string;
      width: number | null;
      height: number | null;
    };

    if (!imageId) {
      return apiFailure(400, "이미지 ID가 필요합니다.");
    }
    console.log(width);
    console.log(height);
    const createdImage = await db.image.create({
      data: {
        imageId,
        isThumb: thumb === "true", // 안전 변환
        postId: postId ?? null, // 글과 바로 연결할 수도 있고 나중에 연결할 수도 있음
        height,
        width,
      },
    });

    return NextResponse.json({ ok: true, data: createdImage });
  } catch (e: unknown) {
    return apiServerFailure("이미지 정보를 저장하지 못했습니다.", e);
  }
};
