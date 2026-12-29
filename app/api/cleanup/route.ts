import { apiFailure, apiServerFailure } from "@/app/lib/server/apiResponse";
import { db } from "@/app/lib/db";
import { deleteCloudflareImage } from "@/app/lib/server/cloudflareImages";
import type { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";

const MIN_ORPHAN_AGE_MS = 24 * 60 * 60 * 1000;
const unattached = {
  OR: [{ postId: null }, { postId: { isSet: false } }],
} satisfies Prisma.ImageWhereInput;

/** postId가 없어도 게시글·프로필·컬렉션이나 비공개를 포함한 포트폴리오에서 사용 중이면 보호한다. */
async function isImageReferenced(imageId: string) {
  // 포트폴리오는 변형 이름을 포함한 전체 URL을 저장하므로 이미지 ID로 확인한다.
  const address = { contains: imageId };
  const [post, profile, collection, project] = await Promise.all([
    db.post.findFirst({
      where: { OR: [{ thumbnail: imageId }, { content: { contains: imageId } }] },
      select: { id: true },
    }),
    db.profile.findFirst({ where: { profileImg: imageId }, select: { id: true } }),
    db.collection.findFirst({ where: { thumbnail: imageId }, select: { id: true } }),
    db.portfolioProjectRecord.findFirst({
      where: { OR: [
        { poster: address }, { video: address },
        { frames: { some: { OR: [{ src: address }, { galleryPoster: address }] } } },
      ] },
      select: { id: true },
    }),
  ]);
  return Boolean(post || profile || collection || project);
}

/** 삭제 대기 중에 연결된 이미지는 다음 저장에서도 사용할 수 있도록 대기를 해제한다. */
async function releaseClaim(id: string) {
  await db.image.updateMany({ where: { id, cleanupPending: true }, data: { cleanupPending: false } });
}

/** 오래된 미연결 이미지를 삭제 대상으로 확보한다. Cloudflare 삭제 확인 후 DB 기록을 제거한다. */
async function cleanup() {
  const expiredOrphan = {
    ...unattached,
    createdAt: { lte: new Date(Date.now() - MIN_ORPHAN_AGE_MS) },
  };
  const orphans = await db.image.findMany({
    where: expiredOrphan,
    select: { id: true, imageId: true, cleanupPending: true },
  });
  let deleted = 0;
  let failed = 0;

  for (const orphan of orphans) {
    try {
      if (await isImageReferenced(orphan.imageId)) {
        if (orphan.cleanupPending) await releaseClaim(orphan.id);
        continue;
      }

      // 조회 후 글 저장이 먼저 끝났다면 postId가 바뀌므로 삭제 대상을 확보할 수 없다.
      const claimed = await db.image.updateMany({
        where: { ...expiredOrphan, id: orphan.id },
        data: { cleanupPending: true },
      });
      if (!claimed.count) continue;

      // 포트폴리오 저장은 postId를 변경하지 않으므로 확보 직전 연결된 이미지도 다시 확인한다.
      if (await isImageReferenced(orphan.imageId)) {
        await releaseClaim(orphan.id);
        continue;
      }
      if (process.env.NEXT_PUBLIC_DEMO !== "true") await deleteCloudflareImage(orphan.imageId);
      const removed = await db.image.deleteMany({
        where: { ...unattached, id: orphan.id, cleanupPending: true },
      });
      deleted += removed.count;
    } catch (error) {
      failed += 1;
      console.error("고아 이미지 정리 실패", orphan.imageId, error);
    }
  }

  return { ok: failed === 0, deleted, failed };
}

async function runCleanup() {
  try {
    const result = await cleanup();
    return NextResponse.json(result, { status: result.ok ? 200 : 502 });
  } catch (e: unknown) {
    return apiServerFailure("이미지를 정리하지 못했습니다.", e);
  }
}

/** 수동 정리 요청은 x-cron-token을 확인한 뒤 정리 작업을 실행한다. */
export const POST = async (req: NextRequest) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("x-cron-token") !== secret) {
    return apiFailure(401, "인증이 필요합니다.");
  }
  return runCleanup();
};

/** 스케줄에서 호출할 때 Vercel이 보낸 Bearer 토큰을 확인한다. */
export const GET = async (req: NextRequest) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return apiFailure(401, "인증이 필요합니다.");
  }
  return runCleanup();
};
