export const GITHUB_OWNER = "myeongwukim";
export const GITHUB_OWNER_ID = "68048820";
export const GITHUB_AUDIENCE = "https://mw-simpleblog.vercel.app/api/portfolio/github";
export const GITHUB_WORKFLOW = ".github/workflows/blog-portfolio-sync.yml";
export type GithubCommit = { sha:string; title:string; date:string };
export type GithubActivity = { updatedAt:string; commits:GithubCommit[]; repository?:string; branch?:string; openIssues?:number|null; deployment?:string|null };
export const repoPattern=/^[a-z0-9_.-]{1,100}$/i;
export function normalizeRepo(value:unknown):string|null {
  if(typeof value!=="string")return null;
  const parts=value.trim().replace(/^https:\/\/github\.com\//i,"").replace(/\/$/,"").split("/");
  if(parts.length!==2||parts[0].toLowerCase()!==GITHUB_OWNER||!repoPattern.test(parts[1])||[".",".."].includes(parts[1]))return null;
  return parts.join("/").toLowerCase();
}
export function normalizeBranch(value:unknown):string|null {
  return typeof value==="string"&&/^[A-Za-z0-9][A-Za-z0-9._/-]{0,99}$/.test(value)&&!value.includes("..")&&!value.includes("//")&&!value.endsWith("/")?value:null;
}
export const activityKey=(repo:string,branch:string)=>repo+"@"+branch;
const shaPattern=/^[a-f0-9]{40}$/;
const date=(value:unknown):string|null=>typeof value==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(value)&&Number.isFinite(Date.parse(value))?new Date(value).toISOString():null;
export function parseGithubPayload(value:unknown, sha:string, now:string, repository:string, branch:string, isPublic:boolean):GithubActivity|null {
  if(!value||typeof value!=="object"||Array.isArray(value))return null;
  const x=value as Record<string,unknown>;
  if(x.sha!==sha||!shaPattern.test(sha)||!Array.isArray(x.commits)||x.commits.length>5||x.commits.length<1)return null;
  const commits:GithubCommit[]=[];
  for(const item of x.commits){
    if(!item||typeof item!=="object"||Array.isArray(item))return null;
    const c=item as Record<string,unknown>,when=date(c.date);
    if(typeof c.sha!=="string"||!shaPattern.test(c.sha)||typeof c.title!=="string"||c.title.length>240||!c.title.trim()||!when)return null;
    commits.push({sha:c.sha,title:c.title.replace(/[\r\n\t]+/g," ").trim(),date:when});
  }
  if(commits[0]?.sha!==sha||new Set(commits.map(c=>c.sha)).size!==commits.length)return null;
  // A private/internal repository never exposes its names, commit messages, SHA, or issues on the public portfolio.
  if(!isPublic)return {updatedAt:now,commits:[]};
  const openIssues=typeof x.openIssues==="number"&&Number.isInteger(x.openIssues)&&x.openIssues>=0&&x.openIssues<=1000000?x.openIssues:null;
  const deployment=typeof x.deployment==="string"&&["success","pending","failure","error"].includes(x.deployment)?x.deployment:null;
  return {updatedAt:now,commits,repository,branch,openIssues,deployment};
}
