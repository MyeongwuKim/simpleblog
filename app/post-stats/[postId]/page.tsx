import PostStatsBody from "../_components/poststatsBody";
import { db } from "@/app/lib/db";
import { notFound } from "next/navigation";

interface PageProps {
  params: Promise<{ postId: string }>;
}

/** 글 관리의 통계 링크로 진입한다. 존재하는 글의 제목·복귀 경로를 조회하고 조회수 화면에 전달한다. */
export default async function PostStatsPage({ params }: PageProps) {
  const { postId } = await params;

  if (!/^[a-f\d]{24}$/i.test(postId)) notFound();
  const post = await db.post.findUnique({ where: { id: postId }, select: { title: true, slug: true } });
  if (!post) notFound();
  return <PostStatsBody postId={postId} title={post.title} slug={post.slug} />;
}
