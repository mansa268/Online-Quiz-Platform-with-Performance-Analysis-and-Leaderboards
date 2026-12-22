import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../lib/api";

export default function AdminProctoringDetailPage() {
  const { attemptId } = useParams();
  const [data, setData] = useState<any>(null); const [error, setError] = useState("");
  useEffect(() => { if (attemptId) api.get(`/proctoring/reports/${attemptId}`).then(response => setData(response.data)).catch(caught => setError(caught.message)); }, [attemptId]);
  if (error) return <div className="card"><div className="alert error">{error}</div><Link to="/admin/proctoring">Back to reports</Link></div>;
  if (!data) return <div className="center-screen">Loading proctoring report...</div>;
  const { report, events } = data;
  return <>
    <div className="page-header"><div><span className="eyebrow">PROCTORING DETAIL</span><h1>{report.exams?.title || "Exam"}</h1><p>{report.profiles?.full_name || report.profiles?.email} · attempt {report.attempt_id}</p></div><Link className="button secondary" to="/admin/proctoring">All reports</Link></div>
    <div className="metrics"><div className="card"><span>Risk score</span><h2>{report.risk_score}/100</h2></div><div className="card"><span>Risk level</span><h2>{report.risk_level}</h2></div><div className="card"><span>Total events</span><h2>{events.length}</h2></div></div>
    <section className="card"><h2>Risk calculation</h2><div className="stat-list">{Object.entries(report.calculation?.contributions || {}).map(([event, points]) => <div key={event}><span>{event.replace(/_/g, " ")}</span><strong>{String(points)} points</strong></div>)}</div><small>Repeated events escalate by 25% per recurrence up to 2×. The displayed score is clamped to 100.</small></section>
    <section className="card"><h2>Chronological event timeline</h2>{!events.length ? <div className="empty">No events recorded.</div> : <div className="timeline">{events.map((event: any) => <article key={event.id} className="timeline-item"><time>{new Date(event.created_at).toLocaleString()}</time><div><strong>{event.event_type.replace(/_/g, " ")}</strong> <span className="status-badge neutral">{event.severity}</span><pre>{JSON.stringify(event.details || {}, null, 2)}</pre></div></article>)}</div>}</section>
  </>;
}
