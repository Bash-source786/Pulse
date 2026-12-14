import { NextRequest,NextResponse } from "next/server";
import { authenticateDevice } from "@/lib/device-auth";
import { validateCapabilityManifest } from "@/lib/capability-registry";
import { getPool } from "@/lib/db";
export const runtime="nodejs";
export async function POST(request:NextRequest){
 const device=await authenticateDevice(request);if(!device)return NextResponse.json({error:"Invalid device credential."},{status:401});
 let body:unknown;try{body=await request.json();}catch{return NextResponse.json({error:"Invalid capability manifest."},{status:400});}
 const manifest=validateCapabilityManifest(body);if(!manifest||manifest.deviceId!==device.id||manifest.platform!==device.platform)return NextResponse.json({error:"Manifest does not match the paired device."},{status:400});
 try{await getPool().query("update pulse_private.devices set capability_manifest=$1::jsonb,last_seen_at=now() where id=$2",[JSON.stringify(manifest),device.id]);return NextResponse.json({ok:true,capabilityCount:manifest.capabilities.length});}
 catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Could not save capabilities."},{status:503});}
}
