/** @jest-environment node */
import { GET, POST } from "@/app/mcp/authorize/route";
import { mcpConfig, ownerSession, createCode } from "@/app/lib/server/mcpAuth";
import { pkceChallenge, type McpConfig } from "@/app/lib/server/mcpAuthPrimitives";
jest.mock("@/app/lib/server/mcpAuth",()=>({
  mcpConfig:jest.fn(),ownerSession:jest.fn(),createCode:jest.fn(),
  oauthError:(error:string,status=400)=>Response.json({error},{status}),privateHeaders:{"Cache-Control":"no-store"},
}));
const c:McpConfig={issuer:"https://blog.example.com",resource:"https://blog.example.com/mcp",clientId:"client",clientSecret:"x".repeat(64),ownerEmail:"owner@example.com",redirectUri:"https://chatgpt.com/connector_platform_oauth_redirect",clientKey:"hash"};
const request=()=>new Request(c.issuer+"/mcp/authorize?"+new URLSearchParams({client_id:c.clientId,redirect_uri:c.redirectUri,response_type:"code",code_challenge_method:"S256",code_challenge:pkceChallenge("v".repeat(43)),state:"test-state",resource:c.resource,scope:"blog:read blog:write"}));
const submit=(consent:string,origin:string|null=c.issuer,decision="allow")=>new Request(c.issuer+"/mcp/authorize",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded",...(origin!==null?{origin}:{})},body:new URLSearchParams({consent,decision})});
async function consent(){
  const r=await GET(request());
  expect(r.status).toBe(200);
  expect(r.headers.get("Referrer-Policy")).toBe("strict-origin");
  expect(r.headers.get("Content-Security-Policy")).toBe("default-src 'none'; form-action 'self' https://chatgpt.com; frame-ancestors 'none'; base-uri 'none'");
  expect(r.headers.get("Cache-Control")).toBe("no-store");
  return (await r.text()).match(/name="consent" value="([^"]+)"/)![1];
}
beforeEach(()=>{
  jest.clearAllMocks();
  jest.mocked(mcpConfig).mockReturnValue(c);
  jest.mocked(ownerSession).mockResolvedValue(true);
  jest.mocked(createCode).mockResolvedValue("test-code");
});
test("consent page allows the same-origin form and redirects with the code",async()=>{
  const token=await consent();
  const res=await POST(submit(token));
  expect(res.status).toBe(303);
  expect(res.headers.get("Referrer-Policy")).toBe("no-referrer");
  const redirect=new URL(res.headers.get("Location")!);
  expect(redirect.origin+redirect.pathname).toBe(c.redirectUri);
  expect(redirect.searchParams.get("code")).toBe("test-code");
  expect(redirect.searchParams.get("state")).toBe("test-state");
  expect(createCode).toHaveBeenCalledTimes(1);
});
test("foreign, opaque and missing origins still fail closed",async()=>{
  const token=await consent();
  for(const origin of ["https://evil.example.com","null",null]){
    expect((await POST(submit(token,origin))).status).toBe(403);
  }
  expect(createCode).not.toHaveBeenCalled();
});
test("expired or tampered consent and a missing owner session cannot issue a code",async()=>{
  const token=await consent();
  expect((await POST(submit("invalid"+token))).status).toBe(400);
  jest.mocked(ownerSession).mockResolvedValue(false);
  expect((await POST(submit(token))).status).toBe(403);
  expect((await GET(request())).status).toBe(303);
  expect(createCode).not.toHaveBeenCalled();
});
test("denial returns an OAuth error without issuing a code",async()=>{
  const token=await consent();
  const res=await POST(submit(token,c.issuer,"deny"));
  expect(res.status).toBe(303);
  expect(new URL(res.headers.get("Location")!).searchParams.get("error")).toBe("access_denied");
  expect(createCode).not.toHaveBeenCalled();
});

test("unregistered callback cannot add an arbitrary destination to consent CSP",async()=>{
  const url=new URL(request().url);
  url.searchParams.set("redirect_uri","https://evil.example.com/callback");
  const result=await GET(new Request(url));
  expect(result.status).toBe(400);
  expect(result.headers.get("Content-Security-Policy")).toBeNull();
  expect(createCode).not.toHaveBeenCalled();
});
