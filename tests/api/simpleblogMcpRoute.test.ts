/** @jest-environment node */
import { GET, POST } from "@/app/mcp/route";
import { authenticateMcp, authChallenge, mcpConfig } from "@/app/lib/server/mcpAuth";
import { callBlogTool } from "@/app/lib/server/mcpPosts";
jest.mock("@/app/lib/server/mcpAuth",()=>({
  mcpConfig:jest.fn(),
  authenticateMcp:jest.fn(),
  privateHeaders:{"Cache-Control":"no-store"},
  authChallenge:jest.fn(()=>Response.json({error:"unauthorized"},{status:401,headers:{"WWW-Authenticate":"Bearer resource_metadata=\"https://blog.example.com/.well-known/oauth-protected-resource/mcp\""}})),
  oauthJson:(data:unknown,status=200)=>Response.json(data,{status}),
  oauthError:(error:string,status=400)=>Response.json({error},{status}),
}));
jest.mock("@/app/lib/server/mcpPosts",()=>({
  InputError:Error,
  tools:[{name:"list_posts",annotations:{readOnlyHint:true}},{name:"create_draft",annotations:{readOnlyHint:false}}],
  callBlogTool:jest.fn(async()=>({posts:[]})),
}));
const c = {issuer:"https://blog.example.com",resource:"https://blog.example.com/mcp",clientId:"client",clientSecret:"secret",ownerEmail:"owner",redirectUri:"https://chatgpt.com",clientKey:"hash"};
const request=(method:string,params?:unknown,id:unknown=1)=>new Request(c.resource,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",method,params,id})});
beforeEach(()=>{
  jest.clearAllMocks();
  jest.mocked(mcpConfig).mockReturnValue(c);
  jest.mocked(authenticateMcp).mockResolvedValue({canWrite:true});
});
test("disabled integration returns 503",async()=>{
  jest.mocked(mcpConfig).mockReturnValue(null);
  expect((await GET(new Request(c.resource))).status).toBe(503);
});
test("anonymous calls cannot invoke any tool",async()=>{
  jest.mocked(authenticateMcp).mockResolvedValue(null);
  expect((await POST(request("tools/call",{name:"create_draft"}))).status).toBe(401);
  expect(authChallenge).toHaveBeenCalled();
  expect(callBlogTool).not.toHaveBeenCalled();
});
test("legacy initialization negotiates a supported version",async()=>{
  const response=await POST(request("initialize",{protocolVersion:"2025-06-18"}));
  const data=await response.json();
  expect(data.result.protocolVersion).toBe("2025-06-18");
});
test("read-only scope excludes write tools and rejects write calls",async()=>{
  jest.mocked(authenticateMcp).mockResolvedValue({canWrite:false});
  const listed=await (await POST(request("tools/list"))).json();
  expect(listed.result.tools.map((t:{name:string})=>t.name)).toEqual(["list_posts"]);
  const denied=await (await POST(request("tools/call",{name:"create_draft",arguments:{}}))).json();
  expect(denied.error.code).toBe(-32602);
  expect(callBlogTool).not.toHaveBeenCalled();
});
test("authenticated calls invoke the selected tool only",async()=>{
  const data=await (await POST(request("tools/call",{name:"list_posts",arguments:{status:"draft"}}))).json();
  expect(data.result.isError).toBe(false);
  expect(callBlogTool).toHaveBeenCalledWith("list_posts",{status:"draft"},c,true);
});
test("disallowed Origin rejected before authentication",async()=>{
  const req=new Request(c.resource,{method:"POST",headers:{origin:"https://evil.example.com","content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/list"})});
  expect((await POST(req)).status).toBe(403);
  expect(authenticateMcp).not.toHaveBeenCalled();
});
