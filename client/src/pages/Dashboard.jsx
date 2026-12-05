import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errList } from "../services/api.js";
import { ErrorBox, JobStatusBadge, PageHeader, StageBadge, fmtDate, panel } from "../components/ui.jsx";

function PanelHeader({ title, to, linkLabel }) {
  return (
    <div className="flex items-center justify-between border-b border-line px-5 py-4">
      <h2 className="text-base font-semibold">{title}</h2>
      {to && <Link to={to} className="text-sm font-medium text-muted hover:text-ink hover:underline">{linkLabel}</Link>}
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [errors, setErrors] = useState([]);

  useEffect(() => {
    Promise.all([api.get("/stats"), api.get("/jobs")])
      .then(([s, j]) => {
        setStats(s.data);
        setJobs(j.data);
      })
      .catch((e) => setErrors(errList(e)));
  }, []);

  if (errors.length) return <ErrorBox errors={errors} />;
  if (!stats) return <p className="text-muted">Loading dashboard...</p>;

  // Every stage in the pipeline, in pipeline order, plus any stage that exists only in the data.
  const stages = [...new Set([...jobs.flatMap((j) => j.stages), ...Object.keys(stats.byStage)])];

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Hiring Overview" />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        <Link to="/admin/applications" className={`${panel} p-4 transition-colors hover:border-ink/30`}>
          <p className="text-sm text-muted">Total</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">{stats.total}</p>
        </Link>
        {stages.map((s) => (
          <Link key={s} to={`/admin/applications?stage=${encodeURIComponent(s)}`} className={`${panel} p-4 transition-colors hover:border-ink/30`}>
            <p className="flex items-center gap-2 text-sm text-muted">
              {s}
            </p>
            <p className="mt-1 text-3xl font-semibold tabular-nums">{stats.byStage[s] || 0}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className={`${panel} lg:col-span-2`}>
          <PanelHeader title="Latest applications" to="/admin/applications" linkLabel="View all" />
          {stats.recent.length === 0 ? (
            <p className="px-5 py-6 text-sm text-muted">No applications yet. Share an apply link from the Jobs page.</p>
          ) : (
            <ul className="divide-y divide-line">
              {stats.recent.map((a) => (
                <li key={a._id}>
                  <Link to={`/admin/applications/${a._id}`} className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-subtle">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{a.candidateId?.name}</p>
                      <p className="truncate text-sm text-muted">{a.jobId?.title}, applied {fmtDate(a.appliedAt)}</p>
                    </div>
                    <StageBadge stage={a.currentStage} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={panel}>
          <PanelHeader title="Applications by job" to="/admin/jobs" linkLabel="Manage jobs" />
          <ul className="divide-y divide-line">
            {jobs.map((j) => (
              <li key={j._id}>
                <Link to={`/admin/applications?jobId=${j._id}`} className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-subtle">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{j.title}</p>
                    <div className="mt-1"><JobStatusBadge status={j.status} /></div>
                  </div>
                  <span className="text-xl font-semibold tabular-nums">{j.applicationCount}</span>
                </Link>
              </li>
            ))}
            {jobs.length === 0 && <li className="px-5 py-6 text-sm text-muted">No jobs yet.</li>}
          </ul>
        </section>
      </div>
    </>
  );
}
