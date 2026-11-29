import type { Comment } from "@prisma/client";
import type { FetchFailure, FetchPage } from "./types";

export type CommentData = Omit<Comment, "createdAt"> & { createdAt: string };

export async function fetchComments(cursor?: string): Promise<InfiniteResponse<CommentData>> {
  const baseUrl = process.env.NEXTAUTH_URL ?? "";
  const search = new URLSearchParams();

  if (cursor) search.set("cursor", cursor);

  const url = `${baseUrl}/api/comments${
    search.toString() ? `?${search.toString()}` : ""
  }`;

  const res = await fetch(url);

  if (!res.ok) {
    return { ok: false, data: [], error: `HTTP ${res.status}` };
  }

  const jsonData: FetchPage<CommentData> | FetchFailure = await res.json();

  if (!jsonData.ok) {
    return { ok: false, data: [], error: jsonData.error };
  }

  return jsonData;
}
