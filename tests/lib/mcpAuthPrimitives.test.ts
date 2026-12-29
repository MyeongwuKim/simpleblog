/** @jest-environment node */
import { mcpConfig, parseAuthorization, pkceChallenge, validVerifier, sealConsent, openConsent, same } from "@/app/lib/server/mcpAuthPrimitives";

const env = {
  NODE_ENV: "test" as const,
  SIMPLEBLOG_MCP_ENABLED: "true",
  SIMPLEBLOG_MCP_ORIGIN: "https://blog.example.com",
  SIMPLEBLOG_MCP_CLIENT_ID: "chatgpt-simpleblog",
  SIMPLEBLOG_MCP_CLIENT_SECRET: "s".repeat(64),
  SIMPLEBLOG_MCP_OWNER_EMAIL: "owner@example.com",
};
const c = mcpConfig(env)!;
const verifier = "v".repeat(43);
function params() {
  return new URLSearchParams({
    client_id:c.clientId, redirect_uri:c.redirectUri, response_type:"code",
    code_challenge_method:"S256", code_challenge:pkceChallenge(verifier),
    state:"session-state", resource:c.resource, scope:"blog:read blog:write"
  });
}
test("disabled, demo, insecure origin and weak secret fail closed",()=>{
  expect(mcpConfig({NODE_ENV:"test"})).toBeNull();
  expect(mcpConfig({...env,NEXT_PUBLIC_DEMO:"true"})).toBeNull();
  expect(mcpConfig({...env,SIMPLEBLOG_MCP_CLIENT_SECRET:"weak"})).toBeNull();
  expect(mcpConfig({...env,SIMPLEBLOG_MCP_ORIGIN:"http://blog.example.com"})).toBeNull();
});
test("S256 PKCE and exact registered redirect/resource allow authorization",()=>{
  expect(validVerifier(verifier)).toBe(true);
  expect(parseAuthorization(params(),c)?.scope).toBe("blog:read blog:write");
  const p=params();p.set("redirect_uri","https://attacker.example.com");
  expect(parseAuthorization(p,c)).toBeNull();
  p.set("redirect_uri",c.redirectUri);p.set("resource","https://another.example.com/mcp");
  expect(parseAuthorization(p,c)).toBeNull();
});
test("rejects missing state, plain PKCE, wrong client and extra scopes",()=>{
  for(const [key,value] of [["state",""],["code_challenge_method","plain"],["client_id","bad"],["scope","blog:read admin"]]){
    const p=params();p.set(key,value);expect(parseAuthorization(p,c)).toBeNull();
  }
});
test("signed authorization consent is time limited and rejects tampering or key changes",()=>{
  const a=parseAuthorization(params(),c)!;const sealed=sealConsent(a,c,1000);
  expect(openConsent(sealed,c,1001)).toEqual(a);
  expect(openConsent(sealed,c,301001)).toBeNull();
  expect(openConsent("x"+sealed,c,1001)).toBeNull();
  expect(openConsent(sealed,{...c,clientSecret:"x".repeat(64)},1001)).toBeNull();
});
test("constant time equality rejects mismatches",()=>{expect(same("abc","abc")).toBe(true);expect(same("abc","abd")).toBe(false);expect(same("abc","ab")).toBe(false);});
