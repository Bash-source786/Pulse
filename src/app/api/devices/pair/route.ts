import { NextRequest,NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createDeviceSecret,hashDeviceSecret } from "@/lib/device-auth";
import { getPool } from "@/lib/db";
export const runtime="nodejs";
export async function POST(request:NextRequest){
 let body:unknown;try{body=await request.json();}catch{return NextResponse.json({error:"Invalid JSON."},{status:400});}
 const input=body as {name?:unknown;platform?:unknown};
 if(typeof input.name!=="string"||!input.name.trim()||input.name.length>120||!["android","ios"].includes(String(input.platform)))return NextResponse.json({error:"Provide a device name and android or ios platform."},{status:400});
 try{const token=createDeviceSecret(),id=randomUUID();await getPool().query("insert into pulse_private.devices(id,owner_id,name,platform,token_hash) values($1,'workspace',$2,$3,$4)",[id,input.name.trim(),input.platform,hashDeviceSecret(token)]);
 return NextResponse.json({deviceId:id,deviceToken:token,warning:"Save this token in OS secure storage. It is displayed once."},{status:201,headers:{"Cache-Control":"no-store"}});}
 catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Device pairing failed."},{status:503});}
}
