import { NextRequest,NextResponse } from "next/server";
import { getPool } from "@/lib/db";
export const runtime="nodejs";
export async function POST(request:NextRequest,context:{params:Promise<{taskId:string}>}){
 const {taskId}=await context.params;let body:unknown;try{body=await request.json();}catch{return NextResponse.json({error:"Invalid approval request."},{status:400});}
 const input=body as {actionIds?:unknown};if(!Array.isArray(input.actionIds)||!input.actionIds.length||input.actionIds.length>20||input.actionIds.some(x=>typeof x!=="string"))return NextResponse.json({error:"Select the exact actions to approve."},{status:400});
 try{const result=await getPool().query("update pulse_private.actions set status='approved',approved_at=now() where task_id=$1 and id=any($2::uuid[]) and status='proposed' returning id",[taskId,input.actionIds]);
 if(result.rowCount!==input.actionIds.length)return NextResponse.json({error:"One or more actions are no longer available for approval."},{status:409});
 await getPool().query("update pulse_private.actions set status='rejected' where task_id=$1 and status='proposed'",[taskId]);
 await getPool().query("update pulse_private.tasks set status='queued',updated_at=now() where id=$1",[taskId]);
 await getPool().query("insert into pulse_private.task_events(task_id,event_type,detail) values($1,'actions_approved',$2::jsonb)",[taskId,JSON.stringify({actionIds:input.actionIds})]);
 return NextResponse.json({approved:result.rows.map(r=>r.id)});}catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Approval failed."},{status:503});}
}
