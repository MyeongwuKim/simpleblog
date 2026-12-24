/** @jest-environment node */
import { callBlogTool } from "@/app/lib/server/mcpPosts";
import { db } from "@/app/lib/db";
import { revalidatePath,revalidateTag } from "next/cache";
import { PORTFOLIO_CACHE_TAG } from "@/app/portfolio/_lib/pagination";
import type { McpConfig } from "@/app/lib/server/mcpAuthPrimitives";
jest.mock("@/app/lib/db",()=>({db:{
  portfolioProjectRecord:{findMany:jest.fn(),findUnique:jest.fn(),updateMany:jest.fn(),findUniqueOrThrow:jest.fn()},
  $transaction:jest.fn(),
}}));
jest.mock("next/cache",()=>({revalidateTag:jest.fn(),revalidatePath:jest.fn()}));
const c={} as McpConfig;
const id="12345678-1234-1234-1234-123456789abc";
const updatedAt=new Date("2026-12-24T00:00:00.000Z");
const record={id,name:"Masil",description:"기존 소개",kind:"mobile",isPublished:true,isCompleted:false,githubRepository:"myeongwukim/routeone",githubBranch:"main",updatedAt,stack:["React"],highlights:[{type:null,title:"여행",description:"여행 기능",solution:null,result:null}],href:"https://example.com",startMonth:null,endMonth:null};
const mock=db.portfolioProjectRecord as unknown as {findMany:jest.Mock;findUnique:jest.Mock;updateMany:jest.Mock;findUniqueOrThrow:jest.Mock};
const call=(name:string,args:unknown,write=true)=>callBlogTool(name,args,c,write);
const patch={project_id:id,expected_updated_at:updatedAt.toISOString(),description:"새 소개",confirm_public_update:true};
beforeEach(()=>{
  jest.clearAllMocks();
  mock.findMany.mockResolvedValue([record]);
  mock.findUnique.mockResolvedValue(record);
  mock.updateMany.mockResolvedValue({count:1});
  mock.findUniqueOrThrow.mockResolvedValue({...record,description:"새 소개",updatedAt:new Date(updatedAt.getTime()+1)});
  (db.$transaction as jest.Mock).mockImplementation((fn)=>fn(db));
});
test("list and get use the portfolio collection with read-only scope",async()=>{
  await expect(call("list_portfolio_projects",{query:"Masil"},false)).resolves.toMatchObject({projects:[{id}],nextOffset:null});
  expect(mock.findMany).toHaveBeenCalledWith(expect.objectContaining({where:{name:{contains:"Masil",mode:"insensitive"}}}));
  await expect(call("get_portfolio_project",{project_id:id},false)).resolves.toMatchObject({project:{id,updatedAt,highlights:[{type:"feature",title:"여행"}]}});
});
test("authorized update patches only provided content and invalidates portfolio cache",async()=>{
  await expect(call("update_portfolio_project",patch)).resolves.toMatchObject({project:{description:"새 소개",githubRepository:record.githubRepository},cacheInvalidated:true});
  const req=mock.updateMany.mock.calls[0][0];
  expect(req.where).toEqual({id,updatedAt});
  expect(Object.keys(req.data).sort()).toEqual(["description","updatedAt"]);
  expect(req.data.description).toBe("새 소개");
  expect(revalidateTag).toHaveBeenCalledWith(PORTFOLIO_CACHE_TAG);
  expect(revalidatePath).toHaveBeenCalledWith("/portfolio");
});
test("read-only, missing confirmation, stale record and unsupported fields reject without writes",async()=>{
  await expect(call("update_portfolio_project",patch,false)).rejects.toThrow("쓰기 권한");
  await expect(call("update_portfolio_project",{...patch,confirm_public_update:false})).rejects.toThrow("승인");
  await expect(call("update_portfolio_project",{...patch,expected_updated_at:new Date(0).toISOString()})).rejects.toThrow("변경");
  for(const forbidden of [{isPublished:false},{githubRepository:"other/repo"},{poster:"new"},{href:"https://test.com"},{media:{}}]){
    await expect(call("update_portfolio_project",{...patch,...forbidden})).rejects.toThrow("지원하지 않는");
  }
  expect(mock.updateMany).not.toHaveBeenCalled();
});
test("a concurrent modification preventing the atomic update does not invalidate caches",async()=>{
  mock.updateMany.mockResolvedValue({count:0});
  await expect(call("update_portfolio_project",patch)).rejects.toThrow("변경");
  expect(revalidateTag).not.toHaveBeenCalled();
});
test("validates shared limits and feature/problem structure",async()=>{
  for(const invalid of [{description:"x".repeat(1501)},{stack:Array(13).fill("React")},{highlights:[{type:"problem",title:"issue",description:"why"}]},{highlights:[{type:"feature",title:"feature",description:"desc",unknown:true}]}]){
    await expect(call("update_portfolio_project",{...patch,...invalid})).rejects.toThrow();
  }
  expect(mock.updateMany).not.toHaveBeenCalled();
  await expect(call("update_portfolio_project",{...patch,stack:["React","React"],highlights:[{type:"problem",title:"issue",description:"why",solution:"fix",result:"verified"}]})).resolves.toMatchObject({cacheInvalidated:true});
  expect(mock.updateMany.mock.calls[0][0].data).toMatchObject({stack:["React"],highlights:[{type:"problem",title:"issue",description:"why",solution:"fix",result:"verified"}]});
});
test("missing projects cannot be created through update",async()=>{
  mock.findUnique.mockResolvedValue(null);
  await expect(call("update_portfolio_project",patch)).rejects.toThrow("찾을 수 없습니다");
  expect(mock.updateMany).not.toHaveBeenCalled();
});
