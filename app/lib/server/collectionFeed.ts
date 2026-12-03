import { db } from "@/app/lib/db";
import type { CollectionFeedItem } from "@/app/lib/fetchers/collections";
import type { FetchPage } from "@/app/lib/fetchers/types";

/** 공개 컬렉션 12개와 각 폴더의 첫 세 공개 글 미리보기를 조회한다. 서버 첫 화면과 추가 페이지 API가 같은 순서와 커서를 사용한다. */
export async function getCollectionFeedPage(cursor?: string | null): Promise<FetchPage<CollectionFeedItem>> {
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
      items: true,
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
  const page = hasMore ? collectionData.slice(0, pageSize) : collectionData;
  // 폴더에 펼칠 글만 추려 한 번에 조회한다. 임시글은 미리보기에 노출하지 않는다.
  const pageWithPreviewIds = page.map(({ items, ...collection }) => ({
    collection,
    ids: [...items].sort((a, b) => a.order - b.order).slice(0, 3).map(({ postId }) => postId),
  }));
  const postIds = [...new Set(pageWithPreviewIds.flatMap(({ ids }) => ids))];
  const previewPosts = postIds.length ? await db.post.findMany({
    where: { id: { in: postIds }, isTemp: false },
    select: { id: true, title: true, slug: true, thumbnail: true, images: { take: 1, select: { imageId: true } } },
  }) : [];
  const previewsById = new Map(previewPosts.map(({ images, ...post }) => [
    post.id, { ...post, thumbnail: post.thumbnail ?? images[0]?.imageId ?? null },
  ]));
  const data = pageWithPreviewIds.map(({ collection, ids }) => ({
    ...collection,
    updatedAt: collection.updatedAt.toISOString(),
    previewPosts: ids.flatMap((id) => {
      const post = previewsById.get(id);
      return post ? [post] : [];
    }),
  }));
  const nextCursor = hasMore ? data[data.length - 1].id : null;

  return { ok: true, data, nextCursor };
}
