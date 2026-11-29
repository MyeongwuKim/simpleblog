import { db } from "@/app/lib/db";
import type { PostListItemData } from "@/app/lib/fetchers/post";
import type { FetchPage } from "@/app/lib/fetchers/types";
import { unstable_cache } from "next/cache";

const periodDays = new Map([
  ["week", 7],
  ["month", 30],
  ["year", 365],
]);

/** 공개 글 12개를 태그·기간 조건에 맞춰 조회하고 다음 요청에 사용할 글 ID를 반환한다. */
export async function getPostsPage({
  cursor,
  tag,
  datetype,
}: {
  cursor?: string;
  tag?: string;
  datetype?: string;
}): Promise<FetchPage<PostListItemData>> {
  const days = datetype ? periodDays.get(datetype) : undefined;
  const take = 12;
  const posts = await db.post.findMany({
    where: {
      isTemp: false,
      ...(tag && tag !== "all" ? { tag: { some: { body: tag } } } : {}),
      ...(days ? { createdAt: { gte: new Date(Date.now() - days * 86400000) } } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: {
      createdAt: true,
      thumbnail: true,
      id: true,
      slug: true,
      preview: true,
      title: true,
      images: true,
    },
  });

  return {
    ok: true,
    data: posts.map((post) => ({
      ...post,
      createdAt: post.createdAt.toISOString(),
      images: post.images.map((image) => ({
        ...image,
        createdAt: image.createdAt.toISOString(),
      })),
    })),
    nextCursor: posts.length === take ? posts[take - 1].id : null,
  };
}

/** 홈과 목록 API가 태그·기간이 같은 첫 페이지를 5분간 함께 사용한다. */
export const getFirstPostsPage = unstable_cache(
  (tag = "all", datetype = "all") => getPostsPage({ tag, datetype }),
  ["posts:v2"],
  { revalidate: 300, tags: ["posts"] }
);
