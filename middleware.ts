import { apiFailure } from "@/app/lib/server/apiResponse";
import { getToken } from "next-auth/jwt";
import { NextRequest, NextResponse } from "next/server";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (request.method !== "POST" && request.method !== "DELETE") {
    return NextResponse.next();
  }

  // The GitHub sync route independently verifies a signed, short-lived GitHub OIDC token.
  if (request.method === "POST" && pathname === "/api/portfolio/github") {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  const token = await getToken({ req: request, secret: process.env.SECRET });

  if (
    !token &&
    !(request.method === "POST" && pathname.startsWith("/api/comments")) &&
    !(
      request.method === "POST" &&
      pathname.startsWith("/api/post/") &&
      pathname.endsWith("/view")
    )
  ) {
    return apiFailure(401, "로그인이 필요합니다.");
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"],
};
