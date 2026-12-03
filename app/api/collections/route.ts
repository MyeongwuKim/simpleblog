import { NextResponse, NextRequest } from "next/server";
import { db } from "@/app/lib/db";
import { Prisma } from "@prisma/client";
import { getCollectionFeedPage } from "@/app/lib/server/collectionFeed";

/** 선택 목록은 ID와 이름만, 컬렉션 피드는 첫 공개 글의 미리보기와 페이지 커서를 함께 반환한다. */
export const GET = async (req: NextRequest) => {
  const mode = req.nextUrl.searchParams.get("mode");

  try {
    if (mode === "all") {
      const collectionData = await db.collection.findMany({
        select: {
          updatedAt: true,
          id: true,
          slug: true,
        },
        orderBy: {
          createdAt: "asc",
        },
      });

      return NextResponse.json({
        ok: true,
        data: collectionData,
      });
    } else {
      return NextResponse.json(await getCollectionFeedPage(req.nextUrl.searchParams.get("cursor")));
    }
  } catch (e: unknown) {
    if (e instanceof Error) {
      return NextResponse.json(
        { ok: false, error: e.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { ok: false, error: "Unknown error" },
      { status: 500 }
    );
  }
};

/** 새 컬렉션을 저장하고 목록에서 사용하는 ID, 이름, 수정 시각을 반환한다. */
export const POST = async (req: NextRequest) => {
  try {
    const { slug } = await req.json();
    const collection = await db.collection.create({
      data: {
        slug,
        title: slug,
      },
      select: {
        id: true,
        slug: true,
        updatedAt: true,
      },
    });
    return NextResponse.json({ ok: true, data: collection });
  } catch (e: unknown) {
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      e.code === "P2002"
    ) {
      return NextResponse.json(
        { ok: false, data: null, error: "중복된 컬렉션 이름입니다." },
        { status: 200 }
      );
    }
    if (e instanceof Error) {
      return NextResponse.json(
        { ok: false, error: e.message },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { ok: false, error: "Unknown error" },
      { status: 500 }
    );
  }
};

export const DELETE = async (req: NextRequest) => {
  try {
    req.nextUrl.searchParams.get("id");
  } catch (e: unknown) {
    if (e instanceof Error) {
      return NextResponse.json(
        { ok: false, error: e.message },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { ok: false, error: "Unknown error" },
      { status: 500 }
    );
  }
};
