import { db } from "@/app/lib/db";
import { revalidateTag } from "next/cache";
import { InputError, fail, object, str, postId, expectedDate, tagNames, validateSlug, previewFor, unchangedMedia, validateKeys } from "./mcpPostInputs";
import type { McpConfig } from "./mcpAuthPrimitives";
import { portfolioTools, callPortfolioTool } from "./mcpPortfolio";

const string={type:"string"} as const;
const idSchema={...string,pattern:"^[a-fA-F0-9]{24}$"};
const dateSchema={...string,description:"get_post 응답에서 반환한 updatedAt ISO 문자열"};
const textSchema={...string,maxLength:120000};
const titleSchema={...string,maxLength:200};
const description={...string,maxLength:300};
const schema=(properties:Record<string,unknown>,required:string[]=[])=>({type:"object",properties,required,additionalProperties:false});
const readAnnotations={readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false};
const writeAnnotations={readOnlyHint:false,destructiveHint:true,idempotentHint:false,openWorldHint:false};
export const tools=[
  {name:"list_posts",description:"공개 글과 임시글의 제목·요약·수정 시각을 조회합니다. 본문 조회는 get_post를 사용합니다.",inputSchema:schema({status:{type:"string",enum:["all","published","draft"]},query:{...string,maxLength:200},limit:{type:"integer",minimum:1,maximum:30},offset:{type:"integer",minimum:0,maximum:10000}}),annotations:readAnnotations},
  {name:"get_post",description:"글 ID로 Markdown 본문, 태그, 공개 여부, 최신 updatedAt을 조회합니다. 수정 전 반드시 조회하세요.",inputSchema:schema({post_id:idSchema},["post_id"]),annotations:readAnnotations},
  {name:"create_draft",description:"새 글을 반드시 임시글로 저장합니다. 사용자 요청에 따라 제목, Markdown, 태그를 저장하며 공개하지 않습니다. 기존 slug와 충돌하면 실패합니다.",inputSchema:schema({title:titleSchema,content:textSchema,slug:{...string,maxLength:150},tags:{type:"array",items:{...string,maxLength:40},minItems:1,maxItems:10},preview:description},["title","content","slug","tags"]),annotations:{...writeAnnotations,destructiveHint:false}},
  {name:"update_post",description:"기존 글의 제목/Markdown/요약만 수정합니다. 태그·이미지 연결·컬렉션·slug·공개 여부는 유지합니다. 공개 글은 사용자가 내용을 확인하고 명시적으로 수정 승인한 경우에만 confirm_public_update=true를 사용하세요.",inputSchema:schema({post_id:idSchema,expected_updated_at:dateSchema,title:titleSchema,content:textSchema,preview:description,confirm_public_update:{type:"boolean",default:false}},["post_id","expected_updated_at"]),annotations:writeAnnotations},
  {name:"publish_draft",description:"임시글을 실제 블로그에 공개 발행합니다. 사용자에게 글 내용을 보여주고 해당 글 발행에 대한 명시적인 승인을 받은 경우만 confirm_publish=true로 호출하세요. 먼저 get_post로 최신 상태를 확인하세요.",inputSchema:schema({post_id:idSchema,expected_updated_at:dateSchema,confirm_publish:{type:"boolean",const:true}},["post_id","expected_updated_at","confirm_publish"]),annotations:writeAnnotations},
  ...portfolioTools
].map(tool=>{
  const securitySchemes=[{type:"oauth2" as const,scopes:tool.annotations.readOnlyHint?["blog:read"]:["blog:read","blog:write"]}];
  return {...tool,securitySchemes,_meta:{...("_meta" in tool ? tool._meta : {}),securitySchemes}};
});
const summarySelect={id:true,title:true,slug:true,preview:true,isTemp:true,createdAt:true,updatedAt:true,collectionId:true} as const;
const detailSelect={...summarySelect,content:true,tagIds:true,tag:{select:{body:true}},thumbnail:true} as const;
type Summary={id:string;slug:string;isTemp:boolean;collectionId:string|null;updatedAt:Date};
const withLinks=<T extends Summary>(p:T,c:McpConfig)=>({...p,publicUrl:p.isTemp?null:c.issuer+"/post/"+encodeURIComponent(p.slug),editorUrl:c.issuer+"/write?id="+p.id});
function invalidate(p:Summary){
  // Same cache tags used by the current post/collection APIs; don't re-run a committed mutation on cache errors.
  try {revalidateTag("posts");revalidateTag("tag");revalidateTag("post");revalidateTag("post:"+p.id);if(p.collectionId)revalidateTag("collections:"+p.collectionId);return true;}
  catch {return false;}
}
const normalizeDate=(date:Date)=>date.toISOString();
function stale(expected:Date, actual:Date){if(normalizeDate(expected)!==normalizeDate(actual))fail("글이 변경되었습니다. get_post로 최신 버전을 다시 확인하세요.");}
export async function callBlogTool(name:string, value:unknown, c:McpConfig, canWrite:boolean):Promise<unknown>{
  if(portfolioTools.some(tool=>tool.name===name))return callPortfolioTool(name,value,canWrite);
  const args=object(value??{});
  if (!tools.some(t=>t.name===name)) return fail("지원하지 않는 도구입니다.");
  if (!["list_posts","get_post"].includes(name) && !canWrite) return fail("쓰기 권한이 없습니다.");
  if(name==="list_posts"){
    validateKeys(args,["status","query","limit","offset"]);
    const status=args.status??"all"; if(typeof status!=="string"||!["all","published","draft"].includes(status))return fail("status가 올바르지 않습니다.");
    const q=args.query===undefined?undefined:str(args.query,"검색어",200).trim();
    const limit=args.limit??15,offset=args.offset??0;
    if(typeof limit!=="number"||!Number.isInteger(limit)||limit<1||limit>30||typeof offset!=="number"||!Number.isInteger(offset)||offset<0||offset>10000)return fail("페이지 범위가 올바르지 않습니다.");
    const rows=await db.post.findMany({where:{...(status==="all"?{}:{isTemp:status==="draft"}),...(q?{title:{contains:q,mode:"insensitive"}}:{})},orderBy:[{updatedAt:"desc"},{id:"desc"}],skip:offset,take:limit+1,select:summarySelect});
    return {posts:rows.slice(0,limit).map(p=>withLinks(p,c)),nextOffset:rows.length>limit?offset+limit:null};
  }
  if(name==="get_post"){
    validateKeys(args,["post_id"]);
    const p=await db.post.findUnique({where:{id:postId(args.post_id)},select:detailSelect});
    if(!p)return fail("글을 찾을 수 없습니다.");
    return withLinks(p,c);
  }
  if(name==="create_draft"){
    validateKeys(args,["title","content","slug","tags","preview"]);
    const title=str(args.title,"제목",200).trim(),content=str(args.content,"Markdown 본문",120000),slug=validateSlug(args.slug),tags=tagNames(args.tags);
    unchangedMedia("",content);
    const preview=args.preview===undefined?previewFor(content):str(args.preview,"요약",300);
    const post=await db.$transaction(async tx=>{
      if(await tx.post.findUnique({where:{slug},select:{id:true}}))return fail("이미 사용 중인 slug입니다. 기존 글을 먼저 조회하세요.");
      const created=await tx.post.create({data:{title,content,slug,preview,isTemp:true,tagIds:[]},select:summarySelect});
      for(const body of tags)await tx.tag.upsert({where:{body},create:{body,isTemp:true,posts:{connect:{id:created.id}}},update:{posts:{connect:{id:created.id}}}});
      return created;
    });
    return {post:withLinks(post,c),cacheInvalidated:invalidate(post)};
  }
  if(name==="update_post"){
    validateKeys(args,["post_id","expected_updated_at","title","content","preview","confirm_public_update"]);
    const id=postId(args.post_id),expected=expectedDate(args.expected_updated_at);
    const title=args.title===undefined?undefined:str(args.title,"제목",200).trim(),content=args.content===undefined?undefined:str(args.content,"Markdown 본문",120000);
    const preview=args.preview===undefined?(content===undefined?undefined:previewFor(content)):str(args.preview,"요약",300);
    if(title===undefined&&content===undefined&&preview===undefined)return fail("수정할 내용이 없습니다.");
    const post=await db.$transaction(async tx=>{
      const current=await tx.post.findUnique({where:{id},select:detailSelect});
      if(!current)return fail("글을 찾을 수 없습니다.");
      stale(expected,current.updatedAt);
      if(!current.isTemp&&args.confirm_public_update!==true)return fail("공개 글 수정 승인이 필요합니다.");
      if(content!==undefined)unchangedMedia(current.content,content);
      const changed=await tx.post.updateMany({where:{id,updatedAt:expected},data:{...(title!==undefined?{title}:{}),...(content!==undefined?{content}:{}),...(preview!==undefined?{preview}:{}),updatedAt:new Date(Math.max(Date.now(),expected.getTime()+1))}});
      if(changed.count!==1)return fail("글이 변경되었습니다. 다시 조회하세요.");
      return tx.post.findUniqueOrThrow({where:{id},select:summarySelect});
    });
    return {post:withLinks(post,c),cacheInvalidated:invalidate(post)};
  }
  if(name==="publish_draft"){
    validateKeys(args,["post_id","expected_updated_at","confirm_publish"]);
    if(args.confirm_publish!==true)return fail("공개 발행 승인이 필요합니다.");
    const id=postId(args.post_id),expected=expectedDate(args.expected_updated_at);
    const post=await db.$transaction(async tx=>{
      const current=await tx.post.findUnique({where:{id},select:detailSelect});
      if(!current)return fail("글을 찾을 수 없습니다.");
      if(!current.isTemp)return fail("이미 공개된 글입니다.");
      stale(expected,current.updatedAt);
      if(!current.title.trim()||!current.content.trim()||!current.tag.length)return fail("제목, 본문, 태그를 입력한 뒤 발행하세요.");
      const changed=await tx.post.updateMany({where:{id,isTemp:true,updatedAt:expected},data:{isTemp:false,createdAt:new Date(),updatedAt:new Date(Math.max(Date.now(),expected.getTime()+1))}});
      if(changed.count!==1)return fail("글이 변경되었습니다. 다시 조회하세요.");
      await tx.tag.updateMany({where:{id:{in:current.tagIds}},data:{isTemp:false}});
      return tx.post.findUniqueOrThrow({where:{id},select:summarySelect});
    });
    return {post:withLinks(post,c),cacheInvalidated:invalidate(post)};
  }
  return fail("지원하지 않는 도구입니다.");
}
export { InputError };

