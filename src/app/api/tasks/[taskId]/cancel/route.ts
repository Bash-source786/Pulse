import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { signalPulseCancellation } from "@/temporal/client";
export const runtime="nodejs";
export async function POST(_request:Request,context:{params:Promise<{taskId:string}>}){const {taskId}=await context.params;const client=await getPool().connect();try{await client.query("begin");const task=await client.query("update pulse_private.tasks set status='cancelled',updated_at=now() where id=$1 and owner_id='workspace' and status not in ('completed','failed','cancelled') returning id",[taskId]);if(!task.rowCount){await client.query("rollback");return NextResponse.json({error:"Task not found or already finished."},{status:409});}
 await client.query("update pulse_private.actions set status='cancelled' where task_id=$1 and status in ('proposed','approved')",[taskId]);await client.query("insert into pulse_private.task_events(task_id,event_type) values($1,'cancelled')",[taskId]);await client.query("commit");try{await signalPulseCancellation(taskId);}catch{}return NextResponse.json({cancelled:true});}
 catch(e){await client.query("rollback");return NextResponse.json({error:e instanceof Error?e.message:"Task cancellation failed."},{status:503});}finally{client.release();}}
