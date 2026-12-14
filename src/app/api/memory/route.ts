import { NextRequest,NextResponse } from "next/server";
import { getPool } from "@/lib/db";
export const runtime="nodejs";
export async function GET(){try{const r=await getPool().query("select id,category,content,source,created_at,updated_at from pulse_private.memories where owner_id='workspace' order by updated_at desc limit 200");return NextResponse.json({memories:r.rows},{headers:{"Cache-Control":"no-store"}});}catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Memory unavailable."},{status:503});}}
export async function POST(request:NextRequest){let body:unknown;try{body=await request.json();}catch{return NextResponse.json({error:"Invalid JSON."},{status:400});}
 const input=body as {content?:unknown;category?:unknown};if(typeof input.content!=="string"||!input.content.trim()||input.content.length>2000)return NextResponse.json({error:"Memory must be 1–2,000 characters."},{status:400});
 const category=typeof input.category==="string"&&/^[a-z_]{2,32}$/.test(input.category)?input.category:"preference";
 try{const r=await getPool().query("insert into pulse_private.memories(owner_id,category,content) values('workspace',$1,$2) returning id,category,content,created_at",[category,input.content.trim()]);return NextResponse.json({memory:r.rows[0]},{status:201});}catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Memory save failed."},{status:503});}}
