import { feedback } from "@/app/lib/feedback";
import type { Tag } from "@prisma/client";
import type { FetchSuccess } from "./types";

export type TagListItem = Pick<Tag, "body"> & {
  id?: Tag["id"];
  _count: { posts: number };
};

export async function fetchTagList(): Promise<FetchSuccess<TagListItem[]>> {
  const url = `/api/tag`;
  const res = await fetch(url, {
    next: {
      tags: ["tag", "posts"],
    },
  });

  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? feedback.unexpected);

  const jsonData: FetchSuccess<TagListItem[]> = await res.json();

  return jsonData;
}
