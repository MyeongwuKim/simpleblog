import { unstable_cache } from "next/cache";
import { NextResponse, NextRequest } from "next/server";
import { db } from "@/app/lib/db";

/** 태그 관리용 목록을 유지하면서 각 태그의 공개 글 수와 전체 공개 글 수를 집계한다. 임시글은 집계하지 않는다. */
const getTagsWithCount = unstable_cache(
  async () => {
    const tagData = await db.tag.findMany({
      where: { isTemp: false },
      select: {
        id: true,
        body: true,
        _count: { select: { posts: { where: { isTemp: false } } } },
      },
    });

    const totalCount = await db.post.count({
      where: { isTemp: false },
    });

    const allTag = {
      body: "전체",
      _count: { posts: totalCount },
    };

    return [allTag, ...tagData];
  },
  ["tags-with-published-count"],
  {
    revalidate: 60, // 1분마다 자동 갱신 (원하면 0으로 해서 강제 무효화 전용으로도 가능)
    tags: ["tag", "posts"], // 두 가지 태그에 모두 반응
  }
);

/** 공개 태그와 공개 글 수를 반환한다. 연결된 공개 글이 없는 태그의 화면 표시 여부는 사용처에서 결정한다. */
export const GET = async () => {
  try {
    const result = await getTagsWithCount();
    return NextResponse.json({ ok: true, data: result });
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

export const DELETE = async (req: NextRequest) => {
  try {
    const id = req.nextUrl.searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { ok: false, error: "삭제할 태그 id가 필요합니다." },
        { status: 400 }
      );
    }

    const posts = await db.post.findMany({
      where: { tagIds: { has: id } }, // 배열 안에 id 포함 여부
      select: { id: true, tagIds: true },
    });
    const updatedPosts = [];
    for (const post of posts) {
      const updated = await db.post.update({
        where: { id: post.id },
        data: {
          tagIds: post.tagIds.filter((tagId) => tagId !== id),
        },
      });
      updatedPosts.push(updated);
    }

    const tagData = await db.tag.delete({
      where: { id },
    });

    return NextResponse.json({
      ok: true,
      data: {
        tag: tagData,
        post: updatedPosts,
      },
    });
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
