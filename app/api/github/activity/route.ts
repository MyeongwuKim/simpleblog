import { apiFailure, apiServerFailure } from "@/app/lib/server/apiResponse";
import { db } from "@/app/lib/db";
import { getGitHubUsername } from "@/app/lib/githubActivity";
import { getGitHubActivity } from "@/app/lib/server/githubActivity";
import { NextResponse } from "next/server";

/** 방문자가 임의 계정을 조회하지 못하도록 저장된 블로그 작성자 GitHub 주소의 공개 활동만 제공한다. */
export async function GET() {
  try {
    const profile = await db.profile.findFirst({ select: { github: true } });
    const username = getGitHubUsername(profile?.github);
    if (!username) return apiFailure(404, "GitHub 프로필 주소가 없습니다.");
    return NextResponse.json({ ok: true, data: await getGitHubActivity(username) });
  } catch (error) {
    return apiServerFailure("GitHub 활동을 불러오지 못했습니다.", error, 503);
  }
}
