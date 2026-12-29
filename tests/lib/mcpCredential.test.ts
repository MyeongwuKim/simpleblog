/** @jest-environment node */
import { authenticateMcp, exchangeToken } from "@/app/lib/server/mcpAuth";
import { mcpConfig, hash, randomToken, pkceChallenge } from "@/app/lib/server/mcpAuthPrimitives";
const records=new Map<string,Record<string,unknown>>();
const fakeDb={
  mcpCredential:{
    findUnique:jest.fn(async({where}:{where:{id:string}})=>records.get(where.id)??null),
    deleteMany:jest.fn(async({where}:{where:{id:string}})=>({count:records.delete(where.id)?1:0})),
    createMany:jest.fn(async({data}:{data:{id:string}[]})=>{for(const row of data)records.set(row.id,row);return {count:data.length};}),
  },
  $transaction:jest.fn(async(fn:(tx:unknown)=>Promise<unknown>):Promise<unknown>=>fn(fakeDb)),
};
jest.mock("@/app/lib/db",()=>({get db(){return fakeDb;}}));
jest.mock("@/app/lib/authOptions",()=>({authOptions:{}}));
jest.mock("next-auth",()=>({getServerSession:jest.fn()}));
const c=mcpConfig({NODE_ENV:"test",SIMPLEBLOG_MCP_ENABLED:"true",SIMPLEBLOG_MCP_ORIGIN:"https://blog.example.com",SIMPLEBLOG_MCP_CLIENT_ID:"client",SIMPLEBLOG_MCP_CLIENT_SECRET:"s".repeat(64),SIMPLEBLOG_MCP_OWNER_EMAIL:"owner@example.com"})!;
const common={clientKey:c.clientKey,audience:c.resource,subject:c.ownerEmail,scope:"blog:read blog:write",expiresAt:new Date(Date.now()+60000)};
beforeEach(()=>{records.clear();jest.clearAllMocks();});
test("authorization code rejects wrong PKCE and is single-use",async()=>{
  const code=randomToken(),verifier="a".repeat(43);
  records.set(hash(code),{...common,kind:"code",challenge:pkceChallenge(verifier),redirectUri:c.redirectUri});
  const p=new URLSearchParams({grant_type:"authorization_code",code,redirect_uri:c.redirectUri,resource:c.resource,code_verifier:"b".repeat(43)});
  expect(await exchangeToken(c,p)).toBeNull();
  p.set("code_verifier",verifier);
  const issued=await exchangeToken(c,p);
  expect(issued?.token_type).toBe("Bearer");
  expect(records.has(hash(code))).toBe(false);
  expect(await exchangeToken(c,p)).toBeNull();
  expect(records.has(issued!.access_token)).toBe(false);
  expect(records.has(hash(issued!.access_token))).toBe(true);
});
test("access token must have correct audience, subject, client and expiration",async()=>{
  const raw=randomToken(),req=new Request(c.resource,{headers:{authorization:"Bearer "+raw}});
  records.set(hash(raw),{...common,kind:"access"});
  expect(await authenticateMcp(req,c)).toEqual({canWrite:true});
  for(const bad of [{audience:"wrong"},{subject:"wrong"},{clientKey:"wrong"},{expiresAt:new Date(0)}]){
    records.set(hash(raw),{...common,...bad,kind:"access"});
    expect(await authenticateMcp(req,c)).toBeNull();
  }
});
