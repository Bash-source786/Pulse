"use client";

import { FormEvent, useState } from "react";

type Activity = { id: string; task: string; status: string; createdAt: string };

export default function Home() {
  const [task, setTask] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState("");
  const [activities, setActivities] = useState<Activity[]>([]);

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
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || data.error || "The task could not be submitted.");
      setActivities(current => [{
        id: crypto.randomUUID(),
        task: clean,
        status: data.status,
        createdAt: new Date().toLocaleTimeString(),
      }, ...current]);
      setTask("");
      setResult(typeof data.message === "string" ? data.message : "");
      setNotice(data.status === "completed" ? "Task completed by the connected agent." : "Task received.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="shell">
    <aside className="sidebar">
      <a className="brand" href="#top"><span className="brand-mark">T</span><span>Tether</span></a>
      <div className="side-label">WORKSPACE</div>
      <a className="nav-item active" href="#home"><span>⌂</span> Overview</a>
      <a className="nav-item" href="#activity"><span>◷</span> Activity</a>
      <div className="sidebar-bottom"><span className="status-dot"/> Private workspace<br/><small>Gateway connection requires setup</small></div>
    </aside>
    <section className="main" id="top">
      <header className="topbar"><span className="eyebrow">PERSONAL OPERATOR</span><div className="profile"><span className="avatar">Y</span><span>You</span></div></header>
      <div className="content" id="home">
        <div className="intro"><div className="eyebrow">YOUR SPACE</div><h1>Make it happen.</h1><p>Give Tether a task. It will work through the connected agent and report what actually happened.</p></div>
        <form className="composer" onSubmit={submitTask}>
          <label htmlFor="task">What would you like done?</label>
          <textarea id="task" value={task} onChange={e => setTask(e.target.value)} placeholder="e.g. Research the best options, compare them, and prepare a summary…" rows={4} maxLength={4000}/>
          <div className="composer-footer"><span>Important actions should require your approval.</span><button disabled={busy || !task.trim()}>{busy ? "Working…" : "Run task"} <span>↗</span></button></div>
        </form>
        {notice && <div className="notice" role="status">{notice}</div>}
        {result && <article className="result-card"><div className="eyebrow">AGENT RESPONSE</div><div className="result-copy">{result}</div></article>}
        <section className="activity" id="activity"><div className="section-heading"><div><div className="eyebrow">WORK LOG</div><h2>Recent activity</h2></div><span className="count">{activities.length}</span></div>
          {activities.length === 0 ? <div className="empty"><div className="empty-icon">⌁</div><strong>Nothing here yet</strong><p>Your submitted tasks and their progress will appear here.</p></div> : <div className="activity-list">{activities.map(item => <article className="activity-row" key={item.id}><div className="activity-icon">↗</div><div className="activity-copy"><strong>{item.task}</strong><small>{item.createdAt}</small></div><span className="status-pill">{item.status}</span></article>)}</div>}
        </section>
        <footer>Tether is private and fail-closed: tasks are not reported as complete unless the connected gateway returns a successful response.</footer>
      </div>
    </section>
  </main>;
}
