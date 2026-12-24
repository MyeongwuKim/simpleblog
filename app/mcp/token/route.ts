import { mcpConfig, checkClient, exchangeToken, oauthError, oauthJson } from "@/app/lib/server/mcpAuth";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function POST(req:Request){
  const c=mcpConfig();
  if(!c)return oauthError("server_disabled",503);
  if(!req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded"))return oauthError("invalid_request");
  const body=await req.text(); if(body.length>16384)return oauthError("invalid_request");
  const p=new URLSearchParams(body);
  if(!checkClient(req,p,c))return oauthError("invalid_client",401);
  if(!["authorization_code","refresh_token"].includes(p.get("grant_type")??""))return oauthError("unsupported_grant_type");
  try{
    const token=await exchangeToken(c,p);
    return token?oauthJson(token):oauthError("invalid_grant");
  }catch {return oauthError("server_error",500);}
}
