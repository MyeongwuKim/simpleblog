import { feedback } from "@/app/lib/feedback";
import type { Profile } from "@prisma/client";
import type { FetchFailure, FetchSuccess } from "./types";

export async function fetchProfile(): Promise<FetchSuccess<Profile | null>> {
  const baseUrl = process.env.NEXTAUTH_URL ?? ""; // undefined면 빈 문자열
  const url = `${baseUrl}/api/profile`;
  const res = await fetch(url);

  const jsonData: FetchSuccess<Profile | null> | FetchFailure = await res.json();

  if (!jsonData.ok) {
    throw new Error(jsonData.error ?? feedback.unexpected);
  }
  return jsonData;
}
