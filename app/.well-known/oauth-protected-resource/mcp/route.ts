import { mcpConfig, protectedMetadata, oauthError, oauthJson } from "@/app/lib/server/mcpAuth";
export const dynamic="force-dynamic";
export const runtime="nodejs";
export function GET(){const c=mcpConfig();return c?oauthJson(protectedMetadata(c)):oauthError("server_disabled",503);}
