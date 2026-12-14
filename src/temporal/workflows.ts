import { condition, defineSignal, proxyActivities, setHandler, sleep } from "@temporalio/workflow";
export type TaskSnapshot={status:string;summary:string;result:Record<string,unknown>};
export const cancelPulseTask=defineSignal("cancelPulseTask");
const activities=proxyActivities<{getTaskSnapshot(taskId:string):Promise<TaskSnapshot>;recordWorkflowEvent(taskId:string,event:string):Promise<void>}>({
 startToCloseTimeout:"30 seconds",
 retry:{initialInterval:"2 seconds",maximumInterval:"30 seconds",backoffCoefficient:2,maximumAttempts:0}
});
export async function pulseTaskWorkflow(taskId:string):Promise<TaskSnapshot>{
 let cancelled=false;setHandler(cancelPulseTask,()=>{cancelled=true;});
 await activities.recordWorkflowEvent(taskId,"temporal_workflow_started");
 let snapshot=await activities.getTaskSnapshot(taskId);
 while(!["completed","failed","cancelled"].includes(snapshot.status)){
  if(cancelled){await activities.recordWorkflowEvent(taskId,"temporal_cancel_signal_received");break;}
  await sleep("5 seconds");
  snapshot=await activities.getTaskSnapshot(taskId);
 }
 await activities.recordWorkflowEvent(taskId,"temporal_workflow_finished");
 return snapshot;
}
