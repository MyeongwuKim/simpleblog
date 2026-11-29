import { NextResponse, NextRequest } from "next/server";
import { db } from "@/app/lib/db";
import { Prisma } from "@prisma/client";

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
      const cursor = req.nextUrl.searchParams.get("cursor");
      const pageSize = 12;

      const collectionData = await db.collection.findMany({
        take: pageSize + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        select: {
          updatedAt: true,
          id: true,
          slug: true,
          title: true,
          thumbnail: true,
          _count: {
            select: {
              posts: true,
            },
          },
        },
        orderBy: {
          updatedAt: "desc",
        },
      });

      const hasMore = collectionData.length > pageSize;
      const data = hasMore ? collectionData.slice(0, pageSize) : collectionData;
      const nextCursor = hasMore ? data[data.length - 1].id : null;

      return NextResponse.json({
        ok: true,
        data,
        nextCursor,
      });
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
