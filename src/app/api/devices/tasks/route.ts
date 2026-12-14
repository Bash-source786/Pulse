import { NextRequest,NextResponse } from "next/server";
import { authenticateDevice } from "@/lib/device-auth";
import { getPool } from "@/lib/db";
export const runtime="nodejs";
export async function GET(request:NextRequest){
 try{const device=await authenticateDevice(request);if(!device)return NextResponse.json({error:"Invalid device credential."},{status:401});
 const client=await getPool().connect();try{await client.query("begin");
 const next=await client.query("select a.id,a.task_id,a.operation,a.package_name,a.parameters,a.risk,t.instruction from pulse_private.actions a join pulse_private.tasks t on t.id=a.task_id where a.status='approved' and t.owner_id=$2 and (t.device_id is null or t.device_id=$1) order by t.created_at,a.sequence for update of a skip locked limit 1",[device.id,device.owner_id]);
 if(!next.rowCount){await client.query("commit");return NextResponse.json({action:null});}
 const a=next.rows[0];await client.query("update pulse_private.actions set status='claimed',claimed_at=now() where id=$1",[a.id]);
 await client.query("update pulse_private.tasks set status='running',device_id=$2,updated_at=now() where id=$1",[a.task_id,device.id]);
 await client.query("insert into pulse_private.task_events(task_id,event_type,detail) values($1,'action_claimed',$2::jsonb)",[a.task_id,JSON.stringify({actionId:a.id,deviceId:device.id})]);
 await client.query("commit");return NextResponse.json({action:a},{headers:{"Cache-Control":"no-store"}});}
 catch(e){await client.query("rollback");throw e;}finally{client.release();}}
 catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Device queue unavailable."},{status:503});}
}
export async function POST(request:NextRequest){
 try{const device=await authenticateDevice(request);if(!device)return NextResponse.json({error:"Invalid device credential."},{status:401});
 const body=await request.json() as {actionId?:unknown;status?:unknown;result?:unknown};
 if(typeof body.actionId!=="string"||!["completed","failed"].includes(String(body.status)))return NextResponse.json({error:"Invalid action result."},{status:400});
 const payload=JSON.stringify(body.result??{});if(payload.length>10000)return NextResponse.json({error:"Result too large."},{status:413});
 const updated=await getPool().query("update pulse_private.actions a set status=$1,result=$2::jsonb where a.id=$3 and a.status='claimed' and exists(select 1 from pulse_private.tasks t where t.id=a.task_id and t.device_id=$4) returning a.task_id",[body.status,payload,body.actionId,device.id]);
 if(!updated.rowCount)return NextResponse.json({error:"Action not found or not claimed by this device."},{status:404});
 await getPool().query("insert into pulse_private.task_events(task_id,event_type,detail) values($1,$2,$3::jsonb)",[updated.rows[0].task_id,"action_"+body.status,JSON.stringify({actionId:body.actionId,result:body.result??{}})]);
 const aggregate=await getPool().query("select count(*) filter(where status not in ('completed','failed','rejected','cancelled'))::int as pending,count(*) filter(where status='failed')::int as failed from pulse_private.actions where task_id=$1",[updated.rows[0].task_id]);
 if(aggregate.rows[0].pending===0) await getPool().query("update pulse_private.tasks set status=$2,completed_at=now(),updated_at=now() where id=$1",[updated.rows[0].task_id,aggregate.rows[0].failed>0?"failed":"completed"]);
 return NextResponse.json({ok:true});}
 catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Could not save action result."},{status:503});}
}
