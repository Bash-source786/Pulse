import { Client, Connection } from "@temporalio/client";
import { pulseTaskWorkflow } from "./workflows";
function config(){const address=process.env.TEMPORAL_ADDRESS;if(!address)throw new Error("TEMPORAL_ADDRESS is not configured.");return {address,namespace:process.env.TEMPORAL_NAMESPACE||"default",taskQueue:process.env.TEMPORAL_TASK_QUEUE||"pulse-operator",apiKey:process.env.TEMPORAL_API_KEY};}
async function connect(){const c=config();const connection=await Connection.connect({address:c.address,...(c.apiKey?{tls:true,apiKey:c.apiKey}:{})});return {client:new Client({connection,namespace:c.namespace}),connection,taskQueue:c.taskQueue};}
export async function startPulseWorkflow(taskId:string){const c=await connect();try{return await c.client.workflow.start(pulseTaskWorkflow,{taskQueue:c.taskQueue,workflowId:`pulse-task-${taskId}`,args:[taskId],workflowExecutionTimeout:"30 days"});}finally{await c.connection.close();}}
export async function signalPulseCancellation(taskId:string){const c=await connect();try{const handle=c.client.workflow.getHandle(`pulse-task-${taskId}`);await handle.signal("cancelPulseTask");}finally{await c.connection.close();}}
