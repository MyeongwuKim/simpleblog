/** @jest-environment node */
import { POST } from "@/app/mcp/route";
import { callBlogTool } from "@/app/lib/server/mcpPosts";
import { db } from "@/app/lib/db";
import { revalidatePath,revalidateTag } from "next/cache";
import { PORTFOLIO_CACHE_TAG } from "@/app/portfolio/_lib/pagination";
import type { McpConfig } from "@/app/lib/server/mcpAuthPrimitives";
jest.mock("@/app/lib/server/mcpAuth",()=>({
  mcpConfig:()=>({issuer:"https://blog.example.com"}),
  authenticateMcp:async()=>({canWrite:true}),
  oauthJson:(data:unknown)=>Response.json(data),
}));
jest.mock("@/app/lib/db",()=>({db:{image:{create:jest.fn()},
  portfolioProjectRecord:{create:jest.fn(),findFirst:jest.fn(),findMany:jest.fn(),findUnique:jest.fn(),updateMany:jest.fn(),findUniqueOrThrow:jest.fn()},
  $transaction:jest.fn(),
}}));
jest.mock("next/cache",()=>({revalidateTag:jest.fn(),revalidatePath:jest.fn()}));
const c={} as McpConfig;
const id="12345678-1234-1234-1234-123456789abc";
const updatedAt=new Date("2026-12-24T00:00:00.000Z");
const record={id,name:"Masil",description:"기존 소개",kind:"mobile",isPublished:true,isCompleted:false,githubRepository:"myeongwukim/routeone",githubBranch:"main",updatedAt,stack:["React"],highlights:[{type:null,title:"여행",description:"여행 기능",solution:null,result:null}],href:"https://example.com",startMonth:null,endMonth:null};
const mock=db.portfolioProjectRecord as unknown as {create:jest.Mock;findFirst:jest.Mock;findMany:jest.Mock;findUnique:jest.Mock;updateMany:jest.Mock;findUniqueOrThrow:jest.Mock};
const call=(name:string,args:unknown,write=true)=>callBlogTool(name,args,c,write);
const patch={project_id:id,expected_updated_at:updatedAt.toISOString(),description:"새 소개",confirm_public_update:true};
beforeEach(()=>{
  jest.clearAllMocks();
  mock.findFirst.mockResolvedValue(null);
  mock.create.mockImplementation(async ({data})=>({...data,updatedAt, startMonth:null,endMonth:null}));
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
  expect(req.where).toEqual({id,updatedAt,isPublished:true});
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

const createArgs={name:" 마실 ",kind:"mobile",description:"여행 코스 앱",stack:["React","React"],highlights:[{type:"feature",title:"코스",description:"여행 코스 구성"}]};
test("creates only a private portfolio with a generated UUID and no fabricated media",async()=>{
  const result=await call("create_portfolio_project",createArgs);
  expect(result).toMatchObject({project:{name:"마실",kind:"mobile",description:"여행 코스 앱",stack:["React"],isPublished:false,isCompleted:false},needsCover:true,cacheInvalidated:true});
  const {data}=mock.create.mock.calls[0][0];
  expect(data).toMatchObject({id:expect.stringMatching(/^[a-f0-9-]{36}$/),isPublished:false,poster:"",href:"",frames:[],githubRepository:null,githubBranch:null});
  expect(mock.findFirst).toHaveBeenCalledWith({where:{name:{equals:"마실",mode:"insensitive"}},select:{id:true}});
  expect(result).toMatchObject({editorPath:"/portfolio/manage/"+data.id});
  expect(revalidatePath).toHaveBeenCalledWith("/portfolio/manage");
  expect(revalidateTag).not.toHaveBeenCalled();
});
test("rejects read-only, publish injection, invalid fields and duplicates before creation",async()=>{
  await expect(call("create_portfolio_project",createArgs,false)).rejects.toThrow("쓰기 권한");
  for(const patch of [{isPublished:true},{poster:"https://example.com"},{id:"arbitrary"},{kind:"other"},{description:""},{name:" "},{is_completed:"false"},{stack:null},{highlights:null},{github_repository:"other/repo"},{github_branch:"main"},{github_repository:"MyeongwuKim/routeone",github_branch:"../bad"}]){
    await expect(call("create_portfolio_project",{...createArgs,...patch})).rejects.toThrow();
  }
  mock.findFirst.mockResolvedValue({id});
  await expect(call("create_portfolio_project",createArgs)).rejects.toThrow("같은 이름");
  expect(mock.create).not.toHaveBeenCalled();
  expect(revalidatePath).not.toHaveBeenCalled();
});
test("optional completion and owner repo are normalized, but project remains private",async()=>{
  await call("create_portfolio_project",{...createArgs,is_completed:true,github_repository:"https://github.com/MyeongwuKim/RouteOne",github_branch:"develop"});
  expect(mock.create.mock.calls[0][0].data).toMatchObject({isPublished:false,isCompleted:true,githubRepository:"myeongwukim/routeone",githubBranch:"develop"});
});

const version={project_id:id,expected_updated_at:updatedAt.toISOString(),confirm_public_update:true};
const file={file_id:"file-123",download_url:"https://files.oaiusercontent.com/test?secret=private"};
const upload={...version,target:"poster",file};
const frames=[{label:"A",src:"a",galleryPoster:"gallery"},{label:"B",src:"b",galleryPoster:null}];
const current={...record,poster:"cover",frames};
const originalEnv=process.env;
const originalFetch=global.fetch;
describe("portfolio image tools",()=>{
  const request=jest.fn();
  let log: jest.SpyInstance;
  beforeEach(()=>{log=jest.spyOn(console,"info").mockImplementation(()=>{});});
  afterEach(()=>{log.mockRestore();});
  beforeEach(()=>{
    process.env={...originalEnv,NEXT_PUBLIC_DEMO:"false",CF_TOKEN:"test",CF_ACCOUNT:"test"};
    global.fetch=request.mockReset();
    mock.findUnique.mockResolvedValue(current);
    mock.findUniqueOrThrow.mockImplementation(async()=>({...current,...mock.updateMany.mock.calls[0][0].data}));
  });
  afterEach(()=>{process.env=originalEnv;global.fetch=originalFetch;});
  test("uploads a ChatGPT file and connects the Cloudflare URL without retaining download credentials",async()=>{
    request.mockResolvedValueOnce(new Response(Buffer.from("89504e470d0a1a0a","hex")))
      .mockResolvedValueOnce(Response.json({success:true,result:{id}}));
    const result=await call("upload_portfolio_image",upload);
    expect(result).toMatchObject({project:{poster:expect.stringContaining("/"+id+"/public"),frames}});
    expect(JSON.stringify(result)).not.toContain("secret");
    expect(db.image.create).toHaveBeenCalledWith({data:{postId:null,imageId:id}});
    expect(request.mock.calls[0][1]).toMatchObject({redirect:"error"});
    expect(mock.updateMany.mock.calls[0][0].where).toEqual({id,updatedAt,isPublished:true});
  });
  test.each(["sandbox:/mnt/data/private.png","/mnt/data/private.png","sediment://file-private","file-private"])(
    "an unresolved attachment %s is distinguished from a blocked download host",async download_url=>{
      await expect(call("upload_portfolio_image",{...upload,file:{...file,download_url}})).rejects.toThrow("ATTACHMENT_UNRESOLVED");
      expect(request).not.toHaveBeenCalled();
      expect(mock.updateMany).not.toHaveBeenCalled();
    });
  test("server logs only attachment shape and hostname even on validation failure",async()=>{
    const file={
      file_name:"private.png",file_id:"file-private",mime_type:"image/png",
      download_url:"https://user:password@storage.example.org:444/private.png?sig=token#fragment",
    };
    await expect(call("upload_portfolio_image",{...upload,file},false)).rejects.toThrow("권한");
    expect(log).not.toHaveBeenCalled();
    await expect(call("upload_portfolio_image",{...upload,file})).rejects.toThrow("ATTACHMENT_URL_INVALID");
    await expect(call("upload_portfolio_image",{...upload,file:{download_url:"sediment://file-private",file_id:"file-private"}})).rejects.toThrow("ATTACHMENT_UNRESOLVED");
    await expect(call("upload_portfolio_image",{...upload,file:"/mnt/data/private.png"})).rejects.toThrow("ATTACHMENT_UNRESOLVED");
    await expect(call("upload_portfolio_image",{...upload,file:{"secret-key":"secret-value",download_url:null}})).rejects.toThrow();
    await expect(call("upload_portfolio_image",{...upload,file:{file_id:"file-private",download_url:"https://file-private"}})).rejects.toThrow("ATTACHMENT_HOST_BLOCKED");
    expect(log.mock.calls).toEqual([
      ["[mcp.portfolio.attachment]",{file:{file_name:"string",file_id:"string",mime_type:"string",download_url:"string"},hostname:"storage.example.org"}],
      ["[mcp.portfolio.attachment]",{file:{download_url:"string",file_id:"string"},hostname:null}],
      ["[mcp.portfolio.attachment]",{file:"string",hostname:null}],
      ["[mcp.portfolio.attachment]",{file:{download_url:"null",unknownFields:1},hostname:null}],
      ["[mcp.portfolio.attachment]",{file:{file_id:"string",download_url:"string"},hostname:null}],
    ]);
    expect(request).not.toHaveBeenCalled();
  });
  test("an unsupported host is rejected without exposing the signed path or query",async()=>{
    const download_url="https://storage.example.org/private?sig=secret";
    const result=call("upload_portfolio_image",{...upload,file:{...file,download_url}});
    await expect(result).rejects.toThrow("ATTACHMENT_HOST_BLOCKED");
    await expect(result).rejects.not.toThrow(/private|secret|file-123/);
    expect(request).not.toHaveBeenCalled();
  });
  const blobHost="oaisdmntprnznorth.blob.core.windows.net";
  const sas="sv=2024-11-04&sr=b&sp=r&se=2099-01-01T00%3A00%3A00Z&sig=test-only%2Bsignature%3D";
  const blobUrl=`https://${blobHost}/private/attachment.png?${sas}`;
  test.each([blobUrl,blobUrl.replace("attachment.png","folder%2Fattachment.png")])(
    "accepts a signed blob from the observed ChatGPT Azure account without logging its path or SAS",async signedUrl=>{
    request.mockResolvedValueOnce(new Response(Buffer.from("89504e470d0a1a0a","hex"),{headers:{"content-type":"application/octet-stream"}}))
      .mockResolvedValueOnce(Response.json({success:true,result:{id}}));
    const result=await call("upload_portfolio_image",{...upload,file:{...file,download_url:signedUrl}});
    expect(result).toMatchObject({project:{poster:expect.stringContaining("/"+id+"/public")}});
    expect(request.mock.calls[0][0].href).toBe(signedUrl);
    expect(request.mock.calls[0][1]).toMatchObject({redirect:"error",cache:"no-store"});
    expect(request.mock.calls[0][1].headers).toBeUndefined();
    expect(log.mock.calls).toEqual([["[mcp.portfolio.attachment]",{
      file:{download_url:"string",file_id:"string"},hostname:blobHost,
    }]]);
    expect(JSON.stringify(result)).not.toMatch(/attachment.png|signature|sig=/);
  });
  test("rejects other storage accounts, lookalikes, invalid paths and unsigned or non-read blob links before fetching",async()=>{
    for(const download_url of [
      blobUrl.replace(blobHost,"unrelated.blob.core.windows.net"),
      blobUrl.replace(blobHost,"oaisdmntprfake.blob.core.windows.net"),
      blobUrl.replace(blobHost,blobHost+".example.org"),
      blobUrl.replace("/attachment.png",""),blobUrl.replace("/attachment.png","/"),
      blobUrl.replace("/attachment.png","/%2F"),blobUrl.replace("attachment.png","..%2Fprivate"),blobUrl.replace(sas,""),
      blobUrl.replace("sr=b","sr=c"),blobUrl.replace("sp=r","sp=rw"),
      blobUrl.replace("sig=","other="),blobUrl+"&sig=other",blobUrl+"&comp=list",
      blobUrl.replace("https:","http:"),blobUrl.replace(blobHost,blobHost+":4040"),
      "https://chatgpt.com/backend-api/estuary/other",
    ]){
      await expect(call("upload_portfolio_image",{...upload,file:{...file,download_url}})).rejects.toThrow("ATTACHMENT_");
    }
    expect(request).not.toHaveBeenCalled();
    expect(mock.updateMany).not.toHaveBeenCalled();
  });
  test("tools/call forwards the full file object, never the owner token, to the download step",async()=>{
    const invoke=async(file:unknown)=>{
      const response=await POST(new Request("https://blog.example.com/mcp",{
        method:"POST",headers:{"content-type":"application/json",authorization:"Bearer test-only"},
        body:JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:{
          name:"upload_portfolio_image",arguments:{...upload,file},
        }}),
      }));
      return (await response.json()).result;
    };
    for(const invalid of ["/mnt/data/a.png",{file_id:"file-private"},{download_url:"file-private"}]){
      const denied=await invoke(invalid);
      expect(denied.isError).toBe(true);
      expect(denied.content[0].text).toContain("ATTACHMENT_UNRESOLVED");
    }
    expect(request).not.toHaveBeenCalled();
    const attachment={...file,file_id:"sediment://file-123",file_name:"표지.png",mime_type:"image/png"};
    request.mockResolvedValueOnce(new Response(null,{status:403}));
    const expired=await invoke(attachment);
    expect(expired.content[0].text).toContain("HTTP 403");
    expect(JSON.stringify(expired)).not.toContain("secret");
    expect(mock.updateMany).not.toHaveBeenCalled();
    request.mockResolvedValueOnce(new Response(Buffer.from("89504e470d0a1a0a","hex"),{headers:{"content-type":"image/png"}}))
      .mockResolvedValueOnce(Response.json({success:true,result:{id}}));
    const saved=await invoke(attachment);
    expect(saved.isError).toBe(false);
    expect(JSON.parse(saved.content[0].text).project.poster).toContain("/"+id+"/public");
    expect(request.mock.calls[1][0].href).toBe(file.download_url);
    expect(request.mock.calls[1][1].headers).toBeUndefined();
  });
  test("reorders whole frames, removes one or swaps the cover like the editor",async()=>{
    const edit=(args:object)=>call("edit_portfolio_images",{...version,...args});
    await expect(edit({action:"reorder",order:[2,1]})).resolves.toMatchObject({project:{frames:[frames[1],frames[0]]}});
    mock.updateMany.mockClear();
    await expect(edit({action:"remove",position:2})).resolves.toMatchObject({project:{frames:[frames[0]]}});
    mock.updateMany.mockClear();
    await expect(edit({action:"promote",position:2})).resolves.toMatchObject({project:{poster:"b",frames:[frames[0],{src:"cover"}]}});
    for(const args of [{action:"reorder",order:[1,1]},{action:"reorder",order:[1]},{action:"remove",position:0},{action:"remove",position:3},{action:"remove",position:1,order:[1]}]){
      await expect(edit(args)).rejects.toThrow();
    }
    expect(request).not.toHaveBeenCalled();
  });
  test("checks scope, publication approval, version, URL and frame limit before transfer",async()=>{
    await expect(call("upload_portfolio_image",upload,false)).rejects.toThrow("권한");
    await expect(call("edit_portfolio_images",{...version,action:"remove",position:1},false)).rejects.toThrow("권한");
    for(const extra of [{confirm_public_update:false},{expected_updated_at:new Date(0).toISOString()},{target:"frame",position:3},{poster:"other"}]){
      await expect(call("upload_portfolio_image",{...upload,...extra})).rejects.toThrow();
    }
    for(const download_url of ["https://files.oaiusercontent.com.example.org","http://files.oaiusercontent.com","https://localhost","https://x@files.oaiusercontent.com"]){
      await expect(call("upload_portfolio_image",{...upload,file:{...file,download_url}})).rejects.toThrow("첨부");
    }
    mock.findUnique.mockResolvedValue({...current,frames:[...frames,...frames,...frames]});
    await expect(call("upload_portfolio_image",{...upload,target:"frame"})).rejects.toThrow("6개");
    expect(request).not.toHaveBeenCalled();
    expect(mock.updateMany).not.toHaveBeenCalled();
  });
  test("blocks invalid signatures, mismatched MIME and oversized streams without uploading",async()=>{
    for(const response of [new Response("<svg/>"),new Response(Buffer.from("ffd8ff","hex"),{headers:{"content-type":"image/png"}}),new Response(new Uint8Array(4194305))]){
      request.mockResolvedValueOnce(response);
      await expect(call("upload_portfolio_image",upload)).rejects.toThrow();
    }
    expect(request).toHaveBeenCalledTimes(3);
    expect(mock.updateMany).not.toHaveBeenCalled();
  });
  test("appends a labeled frame and retains a tracked upload when a concurrent save wins",async()=>{
    const args={...upload,target:"frame",label:"목록"};
    const transfer=()=>request.mockResolvedValueOnce(new Response(Buffer.from("ffd8ff","hex")))
      .mockResolvedValueOnce(Response.json({success:true,result:{id}}));
    transfer();
    await expect(call("upload_portfolio_image",args)).resolves.toMatchObject({project:{
      poster:"cover",frames:[...frames,{label:"목록",src:expect.stringContaining(id)}],
    }});
    jest.clearAllMocks();
    transfer();
    mock.updateMany.mockResolvedValueOnce({count:0});
    await expect(call("upload_portfolio_image",{...args,position:1})).rejects.toThrow("변경");
    expect(db.image.create).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledTimes(2);
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});
