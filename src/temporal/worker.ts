import { NativeConnection, Worker } from "@temporalio/worker";
import * as activities from "./activities";
async function main(){
 const address=process.env.TEMPORAL_ADDRESS;if(!address)throw new Error("TEMPORAL_ADDRESS is required.");
 const namespace=process.env.TEMPORAL_NAMESPACE||"default",taskQueue=process.env.TEMPORAL_TASK_QUEUE||"pulse-operator",apiKey=process.env.TEMPORAL_API_KEY;
 const connection=await NativeConnection.connect({address,...(apiKey?{tls:true,apiKey}:{})});
 const worker=await Worker.create({connection,namespace,taskQueue,workflowsPath:require.resolve("./workflows"),activities});
 await worker.run();
}
main().catch(error=>{process.stderr.write(String(error)+"\n");process.exitCode=1;});
