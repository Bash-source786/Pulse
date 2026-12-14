import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
export const runtime="nodejs";
export async function GET(){try{const r=await getPool().query("select id,name,platform,created_at,last_seen_at,revoked_at,capability_manifest from pulse_private.devices where owner_id='workspace' order by created_at desc");return NextResponse.json({devices:r.rows},{headers:{"Cache-Control":"no-store"}});}catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Device list unavailable."},{status:503});}}
