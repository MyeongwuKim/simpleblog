import { mcpConfig, ownerSession, createCode, oauthError, privateHeaders } from "@/app/lib/server/mcpAuth";
import { parseAuthorization, sealConsent, openConsent } from "@/app/lib/server/mcpAuthPrimitives";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const c = mcpConfig();
  if (!c) return oauthError("server_disabled",503);
  const params = new URL(req.url).searchParams;
  const auth = parseAuthorization(params,c);
  if (!auth || params.toString().length > 4096) return oauthError("invalid_request");
  if (!await ownerSession(c)) {
    const signIn = new URL("/auth/signin",c.issuer);
    signIn.searchParams.set("callbackUrl", "/mcp/authorize?"+params.toString());
    return new Response(null,{status:303,headers:{...privateHeaders,Location:signIn.href}});
  }
  const consent = sealConsent(auth,c);
  // Only a base64url payload and a fixed scope description are rendered, never arbitrary HTML.
  // Native form POSTs under no-referrer send Origin: null. strict-origin keeps the
  // same-origin CSRF check usable without exposing authorization query parameters.
  const write = auth.scope.split(" ").includes("blog:write");
  // Chromium checks form-action again when the native POST redirects to the OAuth client.
  // Only the server-configured callback origin is allowed; parseAuthorization/openConsent
  // still require the exact registered redirect URI, never an arbitrary client URL.
  const callbackOrigin = new URL(c.redirectUri).origin;
  return new Response(`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>SimpleBlog MCP 연결</title></head><body><main><h1>SimpleBlog MCP 연결</h1><p>ChatGPT에 블로그 글·임시글 및 포트폴리오 조회${write?"와 블로그 글 작성·수정·발행 및 포트폴리오 작성·수정·이미지 관리":""} 권한을 부여하시겠습니까?</p><p>공개 글 발행·수정과 공개 포트폴리오 수정은 명시적인 승인 후 별도의 도구로 처리됩니다.</p><form method="post" action="/mcp/authorize"><input type="hidden" name="consent" value="${consent}"><button name="decision" value="allow">연결 허용</button> <button name="decision" value="deny">취소</button></form></main></body></html>`,{headers:{...privateHeaders,"Content-Type":"text/html; charset=utf-8","Referrer-Policy":"strict-origin","Content-Security-Policy":`default-src 'none'; form-action 'self' ${callbackOrigin}; frame-ancestors 'none'; base-uri 'none'`,"X-Content-Type-Options":"nosniff"}});
}
export async function POST(req: Request) {
  const c=mcpConfig();
  if (!c) return oauthError("server_disabled",503);
  if (req.headers.get("origin") !== c.issuer || !await ownerSession(c)) return oauthError("access_denied",403);
  if (!req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) return oauthError("invalid_request");
  const body=await req.text(); if(body.length>10000) return oauthError("invalid_request");
  const p=new URLSearchParams(body), auth=openConsent(p.get("consent")??"",c);
  if (!auth || !["allow","deny"].includes(p.get("decision")??"")) return oauthError("invalid_request");
  const redirect=new URL(auth.redirectUri);
  redirect.searchParams.set("state",auth.state); redirect.searchParams.set("iss",c.issuer);
  if(p.get("decision")==="deny") redirect.searchParams.set("error","access_denied");
  else redirect.searchParams.set("code",await createCode(c,auth));
  return new Response(null,{status:303,headers:{...privateHeaders,Location:redirect.href,"Referrer-Policy":"no-referrer"}});
}


