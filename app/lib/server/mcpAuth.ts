import { db } from "@/app/lib/db";
import { authOptions } from "@/app/lib/authOptions";
import { getServerSession } from "next-auth";
import { hash, mcpConfig, randomToken, pkceChallenge, same, validVerifier, scopes } from "./mcpAuthPrimitives";
import type { AuthorizationRequest, McpConfig } from "./mcpAuthPrimitives";

export { mcpConfig };
export const privateHeaders = { "Cache-Control": "no-store", "Pragma": "no-cache" };
export const oauthJson = (data: unknown, status = 200, headers?: HeadersInit) => {
  const h = new Headers(headers); Object.entries(privateHeaders).forEach(([k,v])=>h.set(k,v));
  return Response.json(data, { status, headers:h });
};
export const oauthError = (error: string, status = 400) => oauthJson({error}, status);
export async function ownerSession(c: McpConfig) {
  const session = await getServerSession(authOptions);
  return session?.user?.email === c.ownerEmail;
}
export function protectedMetadata(c: McpConfig) {
  return { resource: c.resource, authorization_servers:[c.issuer], scopes_supported:scopes, bearer_methods_supported:["header"], resource_name:"SimpleBlog" };
}
export function authorizationMetadata(c: McpConfig) {
  return { issuer:c.issuer, authorization_endpoint:c.issuer+"/mcp/authorize", token_endpoint:c.issuer+"/mcp/token",
    response_types_supported:["code"], grant_types_supported:["authorization_code","refresh_token"],
    token_endpoint_auth_methods_supported:["client_secret_post","client_secret_basic"],
    code_challenge_methods_supported:["S256"], scopes_supported:scopes, authorization_response_iss_parameter_supported:true };
}
export function authChallenge(c: McpConfig) {
  return oauthJson({ error:"unauthorized" },401,{"WWW-Authenticate":'Bearer resource_metadata="'+c.issuer+'/.well-known/oauth-protected-resource/mcp", scope="blog:read blog:write"'});
}
export async function createCode(c: McpConfig, r: AuthorizationRequest) {
  await db.mcpCredential.deleteMany({where:{expiresAt:{lt:new Date()}}});
  const code = randomToken();
  await db.mcpCredential.create({data:{id:hash(code),kind:"code",clientKey:c.clientKey,subject:c.ownerEmail,audience:c.resource,scope:r.scope,challenge:r.challenge,redirectUri:r.redirectUri,expiresAt:new Date(Date.now()+120_000)}});
  return code;
}
export async function authenticateMcp(req: Request, c: McpConfig) {
  const match = /^Bearer ([A-Za-z0-9_-]{43})$/i.exec(req.headers.get("authorization") ?? "");
  if (!match) return null;
  const token = await db.mcpCredential.findUnique({where:{id:hash(match[1])}});
  if (!token || token.kind !== "access" || token.clientKey !== c.clientKey || token.subject !== c.ownerEmail ||
      token.audience !== c.resource || token.expiresAt <= new Date() || !token.scope.split(" ").includes("blog:read")) return null;
  return { canWrite:token.scope.split(" ").includes("blog:write") };
}
export function checkClient(req: Request, params: URLSearchParams, c: McpConfig) {
  let id = params.get("client_id") ?? "", secret = params.get("client_secret") ?? "";
  const auth = req.headers.get("authorization");
  if (auth) {
    const m = /^Basic ([A-Za-z0-9+/=]+)$/i.exec(auth);
    if (!m || secret) return false;
    try {
      const raw = Buffer.from(m[1],"base64").toString("utf8"), split = raw.indexOf(":");
      if (split < 0) return false;
      id = decodeURIComponent(raw.slice(0,split).replace(/\+/g," "));
      secret = decodeURIComponent(raw.slice(split+1).replace(/\+/g," "));
      if (params.has("client_id") && params.get("client_id") !== id) return false;
    } catch {return false;}
  }
  return same(id,c.clientId) && same(secret,c.clientSecret);
}
export async function exchangeToken(c: McpConfig, p: URLSearchParams) {
  const grant = p.get("grant_type");
  if (grant !== "authorization_code" && grant !== "refresh_token") return null;
  const kind = grant === "authorization_code" ? "code" : "refresh";
  const raw = p.get(kind === "code" ? "code" : "refresh_token") ?? "";
  if (!/^[A-Za-z0-9_-]{43}$/.test(raw) || (p.get("resource") ?? c.resource) !== c.resource) return null;
  const id = hash(raw), now = new Date();
  return db.$transaction(async tx => {
    const credential = await tx.mcpCredential.findUnique({where:{id}});
    if (!credential || credential.kind !== kind || credential.expiresAt <= now ||
        credential.clientKey !== c.clientKey || credential.audience !== c.resource || credential.subject !== c.ownerEmail) return null;
    if (kind === "code") {
      const verifier = p.get("code_verifier") ?? "";
      if (p.get("redirect_uri") !== credential.redirectUri || !validVerifier(verifier) ||
          !credential.challenge || !same(pkceChallenge(verifier),credential.challenge)) return null;
    }
    // Refreshing may retain, but never expand the authorization grant.
    const scope = p.get("scope") ?? credential.scope;
    if (scope !== credential.scope) return null;
    const consumed = await tx.mcpCredential.deleteMany({where:{id,kind,expiresAt:{gt:now}}});
    if (consumed.count !== 1) return null;
    const access = randomToken(), refresh = randomToken();
    const common = {clientKey:c.clientKey,subject:c.ownerEmail,audience:c.resource,scope};
    await tx.mcpCredential.createMany({data:[
      {...common,id:hash(access),kind:"access",expiresAt:new Date(now.getTime()+3600_000)},
      {...common,id:hash(refresh),kind:"refresh",expiresAt:new Date(now.getTime()+30*86400_000)}
    ]});
    return { access_token:access, token_type:"Bearer", expires_in:3600, refresh_token:refresh, scope };
  });
}
