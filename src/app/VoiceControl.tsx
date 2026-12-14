"use client";
import { useRef,useState } from "react";
import type { RealtimeSession as RealtimeSessionType } from "@openai/agents/realtime";

export default function VoiceControl(){
 const session=useRef<RealtimeSessionType|null>(null);const [status,setStatus]=useState("Voice is off");const [busy,setBusy]=useState(false);
 async function start(){
  if(busy||session.current)return;setBusy(true);setStatus("Requesting a secure voice session…");
  try{
   const response=await fetch("/api/voice/session",{method:"POST",cache:"no-store"});
   const data=await response.json();if(!response.ok)throw new Error(data.error||"Voice session failed.");
   const {RealtimeAgent,RealtimeSession}=await import("@openai/agents/realtime");
   const agent=new RealtimeAgent({name:"Pulse",instructions:"You are Pulse, a helpful voice interface. You can understand and discuss tasks, but cannot operate the phone from this voice connection. Tell the user to submit a task through the task planner to request actual device actions. Never claim an action was executed."});
   const active=new RealtimeSession(agent);await active.connect({apiKey:data.value});session.current=active;setStatus("Listening. Speak naturally.");
  }catch(e){setStatus(e instanceof Error?e.message:"Could not start voice.");}
  finally{setBusy(false);}
 }
 function stop(){session.current?.close();session.current=null;setStatus("Voice session ended.");}
 return <div className="voice-control"><div><strong>Voice operator</strong><small>{status}</small></div>{session.current?<button type="button" className="voice-stop" onClick={stop}>End voice</button>:<button type="button" onClick={start} disabled={busy}>{busy?"Connecting…":"Start voice"}</button>}</div>;
}
