import { db } from "@/app/lib/db";
import type { CommentData } from "@/app/lib/fetchers/comments";
import type { FetchPage } from "@/app/lib/fetchers/types";

/** 방명록을 최근 작성순으로 12개씩 조회한다. 한 건 더 읽어 마지막 페이지 여부를 판단하고 서버 렌더링과 API에 동일한 결과를 전달한다. */
export async function getCommentsPage(cursor?: string | null): Promise<FetchPage<CommentData>> {
  const pageSize = 12;
  const records = await db.comment.findMany({
    take: pageSize + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
  const data = records.slice(0, pageSize).map((record) => ({ ...record, createdAt: record.createdAt.toISOString() }));
  return { ok: true, data, nextCursor: records.length > pageSize ? data[data.length - 1].id : null };
}
