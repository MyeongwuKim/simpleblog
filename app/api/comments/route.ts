import { feedback } from "@/app/lib/feedback";
import { apiFailure, apiServerFailure, apiSuccess } from "@/app/lib/server/apiResponse";
import { db } from "@/app/lib/db";
import { Comment } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { getCommentsPage } from "@/app/lib/server/commentList";

export const GET = async (req: NextRequest) => {
  try {
    return NextResponse.json(await getCommentsPage(req.nextUrl.searchParams.get("cursor")));
  } catch (e: unknown) {
    return apiServerFailure("방명록을 불러오지 못했습니다.", e);
  }
};

export const POST = async (req: NextRequest) => {
  try {
    const { content, name, isMe, token } = (await req.json()) as Comment & {
      token: unknown;
    };

    //  reCAPTCHA 검증
    const secret = process.env.RECAPTCHA_SECRET_KEY!;
    const verifyRes = await fetch(
      "https://www.google.com/recaptcha/api/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `secret=${secret}&response=${token}`,
      }
    );

    const verification = await verifyRes.json();

    if (!verification.success) {
      return apiFailure(400, "인증에 실패했습니다. 다시 시도해 주세요.");
    }

    const commentData = await db.comment.create({
      data: {
        content,
        name: isMe ? "나" : name,
        isMe,
      },
    });
    return apiSuccess({ data: commentData }, feedback.commentCreated);
  } catch (e: unknown) {
    return apiServerFailure("방명록을 등록하지 못했습니다.", e);
  }
};

export const DELETE = async (req: NextRequest) => {
  try {
    const id = req.nextUrl.searchParams.get("id");

    if (!id) {
      return apiFailure(400, "삭제할 방명록 ID가 필요합니다.");
    }
    const deleteComment = await db.comment.delete({
      where: {
        id,
      },
    });

    return apiSuccess({
      data: deleteComment,
    }, feedback.commentDeleted);
  } catch (e: unknown) {
    return apiServerFailure("방명록을 삭제하지 못했습니다.", e);
  }
};
