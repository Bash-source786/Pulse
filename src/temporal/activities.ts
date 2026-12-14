import { getPool } from "../lib/db";
export async function getTaskSnapshot(taskId:string){
 const r=await getPool().query("select status,summary,result from pulse_private.tasks where id=$1",[taskId]);
 if(!r.rowCount)throw new Error("Pulse task not found.");
 return {status:String(r.rows[0].status),summary:String(r.rows[0].summary),result:(r.rows[0].result??{}) as Record<string,unknown>};
}
export async function recordWorkflowEvent(taskId:string,event:string){
 await getPool().query("insert into pulse_private.task_events(task_id,event_type,detail) values($1,$2,'{}'::jsonb)",[taskId,event]);
}
