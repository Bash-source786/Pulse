import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
export const runtime="nodejs";
export async function DELETE(_request:Request,context:{params:Promise<{id:string}>}){const {id}=await context.params;try{const r=await getPool().query("update pulse_private.devices set revoked_at=now() where id=$1 and owner_id='workspace' and revoked_at is null returning id",[id]);return r.rowCount?NextResponse.json({revoked:true}):NextResponse.json({error:"Device not found or already revoked."},{status:404});}catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Device revocation failed."},{status:503});}}
