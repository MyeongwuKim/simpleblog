/** @jest-environment node */
import { getPublicPortfolioPage } from "@/app/portfolio/_lib/projectRepository";
import {db} from "@/app/lib/db";
jest.mock("@/app/lib/db",()=>({db:{portfolioProjectRecord:{findMany:jest.fn(),count:jest.fn()},portfolioGithubActivity:{findMany:jest.fn()}}}));
jest.mock("@/app/hooks/useUtil",()=>({CLOUDFLARE_IMAGE_DELIVERY_BASE:"https://example.com"}));
jest.mock("next/cache",()=>({unstable_cache:(fn:unknown)=>fn}));
test("public portfolio includes distinct activity without exposing private repo mapping or replacing authored fields",async()=>{
  const record={id:"id",name:"Example",kind:"web",description:"Original description",stack:["React"],href:"",poster:"/portfolio/simpleblog/posts.webp",video:null,frames:[],highlights:[{title:"Original case",description:"Original solution"}],isPublished:true,githubRepository:"myeongwukim/private",githubBranch:"main"};
  (db.portfolioProjectRecord.findMany as jest.Mock).mockResolvedValue([record]);
  (db.portfolioProjectRecord.count as jest.Mock).mockResolvedValue(1);
  (db.portfolioGithubActivity.findMany as jest.Mock).mockResolvedValue([{id:"myeongwukim/private@main",data:{updatedAt:"2026-12-24T00:00:00Z",commits:[]}}]);
  const p=(await getPublicPortfolioPage()).data[0];
  expect(p).toMatchObject({description:"Original description",stack:["React"],highlights:[{title:"Original case"}],githubActivity:{commits:[]}});
  expect(p).not.toHaveProperty("githubRepository");
  expect(p).not.toHaveProperty("githubBranch");
});
