"use client";

import { FormEvent, useEffect, useState } from "react";

type Activity = {
  id: string;
  task: string;
  status: "completed" | "not_configured" | "failed";
  message: string;
  createdAt: string;
};

const STORAGE_KEY = "tether.activity.v1";
const EXAMPLES = [
  "Research a topic and give me a concise briefing with sources.",
  "Compare three options and recommend the strongest choice.",
  "Turn these notes into a clear, organised action plan.",
];

export default function Home() {
  const [task, setTask] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState("");
  const [activities, setActivities] = useState<Activity[]>([]);
  const [agentReady, setGatewayReady] = useState<boolean | null>(null);
  const [historyLoaded, setHistoryLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) setActivities(parsed.slice(0, 50) as Activity[]);
      }
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    setHistoryLoaded(true);
  }, []);

  useEffect(() => {
    if (!historyLoaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(activities.slice(0, 50)));
    } catch {
      setNotice("Your browser could not save activity history. Your current session still works.");
    }
  }, [activities, historyLoaded]);

  useEffect(() => {
    let active = true;
    fetch("/api/agent", { cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (active) setGatewayReady(response.ok && data.configured === true);
      })
      .catch(() => { if (active) setGatewayReady(false); });
    return () => { active = false; };
  }, []);

  async function submitTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = task.trim();
    if (!clean || busy) return;
    setBusy(true);
    setNotice("Sending task to your agent…");
    setResult("");
    try {
      const response = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task: clean }),
      });
      const data: { status?: Activity["status"]; message?: string; error?: string } = await response.json();
      const status = data.status ?? "failed";
      const message = data.message || data.error || "The task could not be completed.";
      const entry: Activity = {
        id: crypto.randomUUID(),
        task: clean,
        status,
        message,
        createdAt: new Date().toISOString(),
      };
      setActivities(current => [entry, ...current].slice(0, 50));
      setTask("");
      setResult(message);
      setNotice(status === "completed"
        ? "The Tether agent returned a response."
        : status === "not_configured"
          ? "The workspace is online, but Tether's AI provider is not configured. Nothing was executed."
          : "The agent did not complete this task.");
    } catch {
      setNotice("Tether could not reach its task endpoint. Nothing has been marked as completed.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.assign("/login");
  }

  function clearHistory() {
    setActivities([]);
    setResult("");
    setNotice("Local activity history cleared.");
  }

  return <main className="shell">
    <aside className="sidebar">
      <a className="brand" href="#top"><span className="brand-mark">T</span><span>Tether</span></a>
      <div className="side-label">WORKSPACE</div>
      <a className="nav-item active" href="#home"><span>⌂</span> Overview</a>
      <a className="nav-item" href="#activity"><span>◷</span> Activity</a>
      <div className="sidebar-bottom">
        <span className={agentReady ? "status-dot ready" : "status-dot"} />
        {agentReady ? "Tether AI engine connected" : "Tether AI engine not configured"}
        <br /><small>{agentReady ? "Ready to receive tasks" : "Workspace is online; add a model provider key to enable responses"}</small>
      </div>
    </aside>
    <section className="main" id="top">
      <header className="topbar"><span className="eyebrow">PERSONAL OPERATOR</span><div className="profile"><span className="avatar">T</span><span>Private workspace</span><button type="button" className="clear-button" onClick={signOut}>Sign out</button></div></header>
      <div className="content" id="home">
        <div className="intro"><div className="eyebrow">YOUR SPACE</div><h1>Make it happen.</h1><p>Give Tether a task. It will send it to your Tether agent and show you exactly what happened.</p></div>
        <form className="composer" onSubmit={submitTask}>
          <label htmlFor="task">What would you like done?</label>
          <textarea id="task" value={task} onChange={e => setTask(e.target.value)} placeholder="Describe the outcome you want. Be as specific as you like…" rows={4} maxLength={4000} />
          <div className="composer-footer"><span>{task.length.toLocaleString()} / 4,000 characters</span><button type="submit" disabled={busy || !task.trim()}>{busy ? "Working…" : "Run task"} <span>↗</span></button></div>
        </form>
        <div className="quick-prompts"><span className="eyebrow">TRY A TASK</span>{EXAMPLES.map(example => <button type="button" className="prompt-chip" key={example} onClick={() => setTask(example)}>{example}</button>)}</div>
        {notice && <div className="notice" role="status">{notice}</div>}
        {result && <article className="result-card"><div className="eyebrow">LATEST AGENT RESPONSE</div><div className="result-copy">{result}</div></article>}
        <section className="activity" id="activity">
          <div className="section-heading"><div><div className="eyebrow">WORK LOG</div><h2>Recent activity</h2></div><div className="activity-actions"><span className="count">{activities.length} saved here</span>{activities.length > 0 && <button type="button" className="clear-button" onClick={clearHistory}>Clear</button>}</div></div>
          {activities.length === 0 ? <div className="empty"><div className="empty-icon">⌁</div><strong>Nothing here yet</strong><p>Tasks and agent responses will be saved on this device.</p></div> : <div className="activity-list">{activities.map(item => <article className="activity-row" key={item.id}><div className="activity-icon">↗</div><div className="activity-copy"><strong>{item.task}</strong><small>{new Date(item.createdAt).toLocaleString()} · {item.message}</small></div><span className={item.status === "completed" ? "status-pill success" : "status-pill"}>{item.status === "not_configured" ? "Not connected" : item.status}</span></article>)}</div>}
        </section>
        <footer>Activity history is stored locally in this browser. Tether never labels a task completed unless the Tether agent returns a successful response. Keep consequential actions behind explicit approval in the agent's tool configuration.</footer>
      </div>
    </section>
  </main>;
}
