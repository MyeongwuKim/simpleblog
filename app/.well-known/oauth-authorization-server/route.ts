import { mcpConfig, authorizationMetadata, oauthError, oauthJson } from "@/app/lib/server/mcpAuth";
export const dynamic="force-dynamic";
export const runtime="nodejs";
export function GET(){const c=mcpConfig();return c?oauthJson(authorizationMetadata(c)):oauthError("server_disabled",503);}
