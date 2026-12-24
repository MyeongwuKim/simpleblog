import {createPublicKey,verify} from "node:crypto";
import {GITHUB_AUDIENCE,GITHUB_OWNER,GITHUB_OWNER_ID,GITHUB_WORKFLOW,normalizeRepo,normalizeBranch} from "./githubActivity";
const issuer="https://token.actions.githubusercontent.com";
type Jwk=JsonWebKey & {kid?:string;alg?:string;use?:string};
export type GithubIdentity={repository:string;branch:string;sha:string;runNumber:number;runAttempt:number;isPublic:boolean};
let cache:{keys:Jwk[];expires:number}|undefined;
async function getKeys(){
  if(cache&&cache.expires>Date.now())return cache.keys;
  const response=await fetch(issuer+"/.well-known/jwks",{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw new Error("GitHub signing keys unavailable");
  const result=await response.json() as {keys?:Jwk[]};
  if(!Array.isArray(result.keys)||result.keys.length>30)throw new Error("Invalid signing keys");
  cache={keys:result.keys,expires:Date.now()+60000};return cache.keys;
}
export function parseClaims(p:Record<string,unknown>,now=Math.floor(Date.now()/1000)):GithubIdentity|null{
  const repository=normalizeRepo(p.repository);
  const branch=typeof p.ref==="string"&&p.ref.startsWith("refs/heads/")?normalizeBranch(p.ref.slice(11)):null;
  const num=(v:unknown)=>typeof v==="string"&&/^\d{1,9}$/.test(v)?Number(v):typeof v==="number"&&Number.isInteger(v)&&v>0&&v<=999999999?v:0;
  const runNumber=num(p.run_number),runAttempt=num(p.run_attempt);
  if(p.iss!==issuer||p.aud!==GITHUB_AUDIENCE||typeof p.exp!=="number"||typeof p.iat!=="number"||p.exp<=now||p.iat>now+30||p.iat<now-900||p.exp-p.iat>900||(p.nbf!==undefined&&(typeof p.nbf!=="number"||p.nbf>now+30))||
    String(p.repository_owner_id)!==GITHUB_OWNER_ID||typeof p.repository_owner!=="string"||p.repository_owner.toLowerCase()!==GITHUB_OWNER||!repository||!branch||p.ref_type!=="branch"||
    typeof p.repository!=="string"||typeof p.workflow_ref!=="string"||p.workflow_ref.toLowerCase()!==(p.repository+"/"+GITHUB_WORKFLOW+"@refs/heads/"+branch).toLowerCase()||
    !["push","workflow_dispatch"].includes(String(p.event_name))||p.runner_environment!=="github-hosted"||
    typeof p.sha!=="string"||!/^[a-f0-9]{40}$/.test(p.sha)||!runNumber||!runAttempt||!["public","private","internal"].includes(String(p.repository_visibility)))return null;
  return {repository,branch,sha:p.sha,runNumber,runAttempt,isPublic:p.repository_visibility==="public"};
}
export async function verifyGithubToken(value:string|null):Promise<GithubIdentity|null>{
  const match=/^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(value??"");
  if(!match||match[1].length>16000)return null;
  const [h,p,s]=match[1].split(".");
  try{
    const header=JSON.parse(Buffer.from(h,"base64url").toString("utf8"));
    if(header.alg!=="RS256"||typeof header.kid!=="string"||header.kid.length>200)return null;
    const claims=JSON.parse(Buffer.from(p,"base64url").toString("utf8"));
    if(!claims||typeof claims!=="object")return null;
    const identity=parseClaims(claims);
    if(!identity)return null;
    const jwk=(await getKeys()).find(k=>k.kid===header.kid&&k.kty==="RSA"&&(!k.alg||k.alg==="RS256")&&(!k.use||k.use==="sig"));
    if(!jwk)return null;
    const key=createPublicKey({key:jwk as import("node:crypto").JsonWebKey,format:"jwk"});
    return verify("RSA-SHA256",Buffer.from(h+"."+p),key,Buffer.from(s,"base64url"))?identity:null;
  }catch{return null;}
}
