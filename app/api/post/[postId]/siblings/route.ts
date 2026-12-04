import { apiFailure, apiServerFailure } from "@/app/lib/server/apiResponse";
import { db } from "@/app/lib/db";
import { NextResponse, NextRequest } from "next/server";
import { ObjectId } from "mongodb";

type PostSiblingRouteContext = {
  params: Promise<{ postId: string }>;
};

export const GET = async (
  req: NextRequest,
  { params }: PostSiblingRouteContext
) => {
  const { postId } = await params;

  if (!ObjectId.isValid(postId)) {
    return apiFailure(400, "글 ID가 올바르지 않습니다.", { data: null });
  }

  try {
    const postData = await db.post.findUnique({
      where: { id: postId },
      select: {
        id: true,
        createdAt: true,
      },
    });
    if (!postData) {
      return apiFailure(404, "존재하지 않는 글입니다.", { data: null });
    }
    // 이전 글 (더 오래된 글)
    const prevPost = await db.post.findFirst({
      where: {
        NOT: {
          isTemp: true,
        },
        createdAt: { lt: postData?.createdAt }, // 현재 글보다 이전
      },
      orderBy: { createdAt: "desc" }, // 가장 가까운 이전 글
      select: {
        id: true,
        title: true,
        slug: true,
      },
    });

    // 다음 글 (더 최신 글)
    const nextPost = await db.post.findFirst({
      where: {
        NOT: {
          isTemp: true,
        },
        createdAt: { gt: postData?.createdAt }, // 현재 글보다 이후
      },
      orderBy: { createdAt: "asc" }, // 가장 가까운 다음 글
      select: {
        id: true,
        title: true,
        slug: true,
      },
    });

    return NextResponse.json({
      ok: true,
      data: {
        prev: prevPost,
        next: nextPost,
      },
    });
  } catch (e: unknown) {
    return apiServerFailure("이전·다음 글을 불러오지 못했습니다.", e);
  }
};
