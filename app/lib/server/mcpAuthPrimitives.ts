import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const scopes = ["blog:read", "blog:write"] as const;
export const hash = (value: string) => createHash("sha256").update(value).digest("hex");
export const randomToken = () => randomBytes(32).toString("base64url");
export function same(a: string, b: string) {
  const aa = Buffer.from(a), bb = Buffer.from(b);
  return aa.length === bb.length && timingSafeEqual(aa, bb);
}
export const pkceChallenge = (verifier: string) => createHash("sha256").update(verifier).digest("base64url");
export const validVerifier = (value: string) => /^[A-Za-z0-9._~-]{43,128}$/.test(value);
export const validChallenge = (value: string) => /^[A-Za-z0-9_-]{43}$/.test(value);

export type McpConfig = {
  issuer: string; resource: string; clientId: string; clientSecret: string;
  redirectUri: string; ownerEmail: string; clientKey: string;
};
export function mcpConfig(env: NodeJS.ProcessEnv = process.env): McpConfig | null {
  if (env.SIMPLEBLOG_MCP_ENABLED !== "true" || env.NEXT_PUBLIC_DEMO === "true") return null;
  const { SIMPLEBLOG_MCP_ORIGIN: origin, SIMPLEBLOG_MCP_CLIENT_ID: clientId,
    SIMPLEBLOG_MCP_CLIENT_SECRET: clientSecret, SIMPLEBLOG_MCP_OWNER_EMAIL: ownerEmail } = env;
  if (!origin || !clientId || !clientSecret || clientSecret.length < 32 || !ownerEmail) return null;
  try {
    const url = new URL(origin);
    if (url.protocol !== "https:" || url.origin !== origin || url.username || url.password) return null;
    if (env.NEXTAUTH_URL && new URL(env.NEXTAUTH_URL).origin !== origin) return null;
    const redirectUri = env.SIMPLEBLOG_MCP_REDIRECT_URI ?? "https://chatgpt.com/connector_platform_oauth_redirect";
    const redirect = new URL(redirectUri);
    if (redirect.protocol !== "https:" || redirect.username || redirect.password || redirect.hash) return null;
    return { issuer: origin, resource: origin + "/mcp", clientId, clientSecret, ownerEmail, redirectUri, clientKey: hash(clientId + "\0" + clientSecret) };
  } catch { return null; }
}

export type AuthorizationRequest = { clientId: string; redirectUri: string; challenge: string; scope: string; resource: string; state: string };
export function parseAuthorization(p: URLSearchParams, c: McpConfig): AuthorizationRequest | null {
  const clientId = p.get("client_id") ?? "", redirectUri = p.get("redirect_uri") ?? "";
  const challenge = p.get("code_challenge") ?? "", state = p.get("state") ?? "";
  const resource = p.get("resource") ?? c.resource;
  const requested = (p.get("scope") || scopes.join(" ")).split(/\s+/).filter(Boolean);
  if (clientId !== c.clientId || redirectUri !== c.redirectUri || resource !== c.resource ||
      p.get("response_type") !== "code" || p.get("code_challenge_method") !== "S256" ||
      !validChallenge(challenge) || !state || state.length > 2048 ||
      requested.some(s => !scopes.includes(s as typeof scopes[number])) ||
      !requested.includes("blog:read")) return null;
  return { clientId, redirectUri, challenge, state, resource, scope: [...new Set(requested)].join(" ") };
}

export function sealConsent(request: AuthorizationRequest, c: McpConfig, now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({request, subject:c.ownerEmail, expiresAt: now + 300_000})).toString("base64url");
  const mac = createHmac("sha256", c.clientSecret).update("consent:" + payload).digest("base64url");
  return payload + "." + mac;
}
export function openConsent(value: string, c: McpConfig, now = Date.now()): AuthorizationRequest | null {
  if (value.length > 8192) return null;
  const [payload, mac, extra] = value.split(".");
  if (!payload || !mac || extra !== undefined || !same(mac, createHmac("sha256", c.clientSecret).update("consent:" + payload).digest("base64url"))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (data.subject !== c.ownerEmail || typeof data.expiresAt !== "number" || data.expiresAt < now) return null;
    const r = data.request as AuthorizationRequest;
    return parseAuthorization(new URLSearchParams({client_id:r.clientId,redirect_uri:r.redirectUri,code_challenge:r.challenge,code_challenge_method:"S256",response_type:"code",scope:r.scope,resource:r.resource,state:r.state}), c);
  } catch { return null; }
}
