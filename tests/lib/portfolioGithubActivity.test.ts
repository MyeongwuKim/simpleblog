/** @jest-environment node */
import { generateKeyPairSync,sign } from "node:crypto";
import { normalizeRepo,parseGithubPayload,GITHUB_AUDIENCE,GITHUB_WORKFLOW } from "@/app/portfolio/_lib/githubActivity";
import { parseClaims,verifyGithubToken } from "@/app/portfolio/_lib/githubOidc";
const now=Math.floor(Date.now()/1000),sha="a".repeat(40),repo="MyeongwuKim/simpleblog";
const claims={iss:"https://token.actions.githubusercontent.com",aud:GITHUB_AUDIENCE,iat:now,exp:now+300,repository:repo,repository_owner:"MyeongwuKim",repository_owner_id:"68048820",ref:"refs/heads/main",ref_type:"branch",workflow_ref:repo+"/"+GITHUB_WORKFLOW+"@refs/heads/main",event_name:"push",runner_environment:"github-hosted",sha,run_number:"1",run_attempt:"1",repository_visibility:"public"};
const body={sha,commits:[{sha,title:"feat: add timer",date:"2026-12-24T00:00:00Z"}],openIssues:2,deployment:"success"};
test("owner repository mapping is explicit and rejects foreign owners",()=>{
 expect(normalizeRepo("https://github.com/MyeongwuKim/SimpleBlog")).toBe("myeongwukim/simpleblog");
 expect(normalizeRepo("someone/simpleblog")).toBeNull();
 expect(normalizeRepo("MyeongwuKim/..")).toBeNull();
});
test("signed identity is scoped to the owner, intended audience and workflow",()=>{
 expect(parseClaims(claims,now)).toMatchObject({repository:"myeongwukim/simpleblog",sha,runNumber:1});
 for(const change of [{repository_owner_id:"1"},{aud:"wrong"},{workflow_ref:"wrong"},{event_name:"pull_request"},{exp:now-1},{ref_type:"tag"}])expect(parseClaims({...claims,...change},now)).toBeNull();
});
test("private repositories only expose the synchronization date",()=>{
 const date="2026-12-24T00:00:00Z";
 expect(parseGithubPayload(body,sha,date,repo,"main",false)).toEqual({updatedAt:date,commits:[]});
 expect(parseGithubPayload(body,sha,date,repo,"main",true)).toMatchObject({repository:repo,openIssues:2,commits:[{title:"feat: add timer"}]});
 expect(parseGithubPayload({...body,sha:"b".repeat(40)},sha,date,repo,"main",true)).toBeNull();
});
test("JWT requires a valid GitHub RSA signature",async()=>{
 const {privateKey,publicKey}=generateKeyPairSync("rsa",{modulusLength:2048});
 const key={...publicKey.export({format:"jwk"}),kid:"test-key",alg:"RS256",use:"sig"};
 const original=global.fetch;
 global.fetch=jest.fn(async()=>Response.json({keys:[key]}));
 try{
   const b64=(x:unknown)=>Buffer.from(JSON.stringify(x)).toString("base64url");
   const input=b64({alg:"RS256",kid:"test-key"})+"."+b64(claims);
   const signature=sign("RSA-SHA256",Buffer.from(input),privateKey).toString("base64url");
   expect(await verifyGithubToken("Bearer "+input+"."+signature)).toMatchObject({sha});
   expect(await verifyGithubToken("Bearer "+input+"."+Buffer.from("bad").toString("base64url"))).toBeNull();
 }finally{global.fetch=original;}
});
