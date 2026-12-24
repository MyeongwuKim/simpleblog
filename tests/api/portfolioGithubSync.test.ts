/** @jest-environment node */
import { POST } from "@/app/api/portfolio/github/route";
import { verifyGithubToken } from "@/app/portfolio/_lib/githubOidc";
import {db} from "@/app/lib/db";
import {revalidateTag} from "next/cache";
jest.mock("@/app/portfolio/_lib/githubOidc",()=>({verifyGithubToken:jest.fn()}));
jest.mock("@/app/lib/db",()=>({db:{portfolioProjectRecord:{findFirst:jest.fn()},portfolioGithubActivity:{updateMany:jest.fn(),create:jest.fn()}}}));
jest.mock("next/cache",()=>({revalidateTag:jest.fn(),revalidatePath:jest.fn()}));
const sha="a".repeat(40);
const identity={repository:"myeongwukim/simpleblog",branch:"main",sha,runNumber:5,runAttempt:1,isPublic:true};
const req=()=>new Request("https://mw-simpleblog.vercel.app/api/portfolio/github",{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer test"},body:JSON.stringify({sha,commits:[{sha,title:"fix: test",date:"2026-12-24T00:00:00Z"}],deployment:"success"})});
beforeEach(()=>{jest.clearAllMocks();jest.mocked(verifyGithubToken).mockResolvedValue(identity);(db.portfolioProjectRecord.findFirst as jest.Mock).mockResolvedValue({id:"linked"});(db.portfolioGithubActivity.updateMany as jest.Mock).mockResolvedValue({count:1});});
test("unauthenticated request cannot access the database",async()=>{jest.mocked(verifyGithubToken).mockResolvedValue(null);expect((await POST(req())).status).toBe(401);expect(db.portfolioProjectRecord.findFirst).not.toHaveBeenCalled();});
test("unlinked other repository cannot update data",async()=>{jest.mocked(verifyGithubToken).mockResolvedValue({...identity,repository:"myeongwukim/another"});(db.portfolioProjectRecord.findFirst as jest.Mock).mockResolvedValue(null);expect(await (await POST(req())).json()).toMatchObject({skipped:"repository_not_linked"});expect(db.portfolioGithubActivity.updateMany).not.toHaveBeenCalled();});
test("records only GitHub activity and invalidates portfolio cache",async()=>{expect(await (await POST(req())).json()).toMatchObject({ok:true,updated:true,sha});expect(db.portfolioGithubActivity.updateMany).toHaveBeenCalledWith(expect.objectContaining({where:{id:"myeongwukim/simpleblog@main",OR:[{runNumber:{lt:5}},{runNumber:5,runAttempt:{lte:1}}]}}));expect(revalidateTag).toHaveBeenCalledWith("portfolio:public");});
