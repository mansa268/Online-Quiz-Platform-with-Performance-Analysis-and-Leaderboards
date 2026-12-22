import { useEffect, useState } from "react";
import { BookOpen, ClipboardList, FileQuestion, Users } from "lucide-react";
import { api } from "../lib/api";
import { MetricCard } from "../components/MetricCard";

type AdminDashboardData = {
  total_students: number;
  active_students: number;
  total_exams: number;
  published_exams: number;
  draft_exams: number;
  total_questions: number;
  total_attempts: number;
  average_score: number;
  active_multiplayer_rooms: number;
  suspicious_attempts: number;
  high_risk_cases: number;
  recent_registrations: Array<{ id: string; full_name: string; email?: string; created_at: string }>;
  recent_submissions: Array<{ id: string; percentage: number; submitted_at: string; profiles?: { full_name: string }; exams?: { title: string } }>;
};

export default function AdminDashboard() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [error, setError] = useState("");
  const [game, setGame] = useState<any>(null);

  useEffect(() => {
    api.get("/admin/dashboard")
      .then((response) => setData(response.data))
      .catch((caught) => setError(caught.message));
    api.get("/admin/gamification-stats").then(response=>setGame(response.data)).catch(()=>setGame(null));
  }, []);

  return (
    <>
      <div className="page-header">
        <div>
          <span className="eyebrow">ADMINISTRATION</span>
          <h1>Admin Dashboard</h1>
          <p>Monitor real platform activity and manage academic content.</p>
        </div>
      </div>
      {error && <div className="alert error">{error}</div>}
      <div className="metrics">
        <MetricCard icon={Users} title="Students" value={data?.total_students ?? 0} />
        <MetricCard icon={ClipboardList} title="Exams" value={data?.total_exams ?? 0} />
        <MetricCard icon={FileQuestion} title="Questions" value={data?.total_questions ?? 0} />
        <MetricCard icon={BookOpen} title="Attempts" value={data?.total_attempts ?? 0} />
      </div>
      <div className="grid-2">
        <section className="card form-stack">
          <h2>Live counts</h2>
          <div className="stat-list">
            <div><span>Active students</span><strong>{data?.active_students ?? 0}</strong></div>
            <div><span>Published exams</span><strong>{data?.published_exams ?? 0}</strong></div>
            <div><span>Draft exams</span><strong>{data?.draft_exams ?? 0}</strong></div>
            <div><span>Average score</span><strong>{data?.average_score ?? 0}%</strong></div>
            <div><span>Active multiplayer rooms</span><strong>{data?.active_multiplayer_rooms ?? 0}</strong></div>
            <div><span>Suspicious attempts</span><strong>{data?.suspicious_attempts ?? 0}</strong></div>
            <div><span>High-risk cases</span><strong>{data?.high_risk_cases ?? 0}</strong></div>
          </div>
        </section>

        <section className="card">
          <h2>Recent registrations</h2>
          {!data?.recent_registrations?.length ? (
            <div className="empty">No registrations found.</div>
          ) : (
            <div className="stack-list">
              {data.recent_registrations.map((user) => (
                <div className="list-row" key={user.id}>
                  <div>
                    <strong>{user.full_name}</strong>
                    <small>{user.email || "No email available"}</small>
                  </div>
                  <span>{new Date(user.created_at).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
      <section className="card"><h2>Recent submissions</h2>{!data?.recent_submissions?.length ? <div className="empty">No submissions found.</div> : <div className="stack-list">{data.recent_submissions.map(item => <div className="list-row" key={item.id}><div><strong>{item.exams?.title || "Exam"}</strong><small>{item.profiles?.full_name || "Student"} · {new Date(item.submitted_at).toLocaleString()}</small></div><span>{Math.round(item.percentage)}%</span></div>)}</div>}</section>
      <div className="grid-2 dashboard-insights"><section className="card"><h2>Gamification activity</h2><div className="stat-list"><div><span>Total XP awarded</span><strong>{game?.total_xp_awarded??0}</strong></div><div><span>Ranked learners</span><strong>{game?.leaderboard_activity?.ranked_learners??0}</strong></div><div><span>Completed quizzes</span><strong>{game?.leaderboard_activity?.total_completed_quizzes??0}</strong></div></div></section><section className="card"><h2>Most active learners</h2><div className="stack-list">{(game?.most_active_learners||[]).slice(0,5).map((x:any)=><div className="list-row" key={x.user_id}><span>{x.full_name}</span><strong>{x.total_xp} XP</strong></div>)}</div></section><section className="card"><h2>Longest streaks</h2><div className="stack-list">{(game?.longest_streaks||[]).slice(0,5).map((x:any)=><div className="list-row" key={x.user_id}><span>{x.full_name}</span><strong>{x.longest_streak} days</strong></div>)}</div></section><section className="card"><h2>Badge distribution</h2><div className="stack-list">{(game?.badge_distribution||[]).map((x:any)=><div className="list-row" key={x.badge}><span>{x.badge}</span><strong>{x.count}</strong></div>)}</div></section></div>
    </>
  );
}
