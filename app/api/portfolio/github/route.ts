import { db } from "@/app/lib/db";
import { Prisma } from "@prisma/client";
import { revalidatePath,revalidateTag } from "next/cache";
import { PORTFOLIO_CACHE_TAG } from "@/app/portfolio/_lib/pagination";
import { activityKey,parseGithubPayload } from "@/app/portfolio/_lib/githubActivity";
import { verifyGithubToken } from "@/app/portfolio/_lib/githubOidc";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
/** Only an owner-repository GitHub-hosted workflow with a verified short-lived OIDC token may submit activity.
 * Only linked repositories (or the explicitly authorized SimpleBlog repository) can update activity; public display requires an admin link. */
export async function POST(req:Request){
  if(process.env.NEXT_PUBLIC_DEMO==="true")return reply({error:"disabled"},503);
  const identity=await verifyGithubToken(req.headers.get("authorization"));
  if(!identity)return reply({error:"unauthorized"},401);
  if(!req.headers.get("content-type")?.startsWith("application/json"))return reply({error:"invalid_content_type"},415);
  try{
    const raw=await req.text(); if(Buffer.byteLength(raw)>18000)return reply({error:"too_large"},413);
    const payload=parseGithubPayload(JSON.parse(raw),identity.sha,new Date().toISOString(),identity.repository,identity.branch,identity.isPublic);
    if(!payload)return reply({error:"invalid_snapshot"},400);
    const mapped=await db.portfolioProjectRecord.findFirst({where:{githubRepository:identity.repository,githubBranch:identity.branch},select:{id:true}});
    if(!mapped&&!(identity.repository==="myeongwukim/simpleblog"&&identity.branch==="main"))return reply({ok:true,skipped:"repository_not_linked"});
    const id=activityKey(identity.repository,identity.branch);
    const order={OR:[{runNumber:{lt:identity.runNumber}},{runNumber:identity.runNumber,runAttempt:{lte:identity.runAttempt}}]};
    const data={runNumber:identity.runNumber,runAttempt:identity.runAttempt,data:payload as Prisma.InputJsonValue};
    // Delayed retries of an older push cannot overwrite the most recent workflow run.
    let changed=await db.portfolioGithubActivity.updateMany({where:{id,...order},data});
    if(!changed.count){
      try{await db.portfolioGithubActivity.create({data:{id,...data}});changed={count:1};}
      catch(e){if(!(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==="P2002"))throw e;
        changed=await db.portfolioGithubActivity.updateMany({where:{id,...order},data});
      }
    }
    if(changed.count){revalidatePath("/portfolio");revalidateTag(PORTFOLIO_CACHE_TAG);}
    return reply({ok:true,updated:!!changed.count,sha:identity.sha});
  }catch(e){return reply({error:e instanceof SyntaxError?"invalid_json":"sync_failed"},e instanceof SyntaxError?400:500);}
}
