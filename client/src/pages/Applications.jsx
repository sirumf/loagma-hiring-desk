import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Search, Download, Trash2, ChevronRight } from "lucide-react";
import api, { errList } from "../services/api.js";
import { ActionMenu, ConfirmDialog, ErrorBox, PageHeader, StageBadge, btnSecondary, fmtDate, inputCls, panel } from "../components/ui.jsx";

export default function Applications() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const search = params.get("search") || "";
  const jobId = params.get("jobId") || "";
  const stage = params.get("stage") || "";
  const page = Number(params.get("page") || 1);

  const [q, setQ] = useState(search);
  const [jobs, setJobs] = useState([]);
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  function update(patch) {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  }

  useEffect(() => {
    api.get("/jobs").then((r) => setJobs(r.data)).catch((e) => setErrors(errList(e)));
  }, []);

  useEffect(() => {
    if (q === search) return;
    const t = setTimeout(() => update({ search: q, page: "" }), 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    setLoading(true);
    api
      .get("/applications", { params: { search, jobId, stage, page, limit: 15 } })
      .then((r) => { setData(r.data); setErrors([]); })
      .catch((e) => setErrors(errList(e)))
      .finally(() => setLoading(false));
  }, [search, jobId, stage, page, reloadKey]);

  const stageOptions = useMemo(() => {
    const source = jobId ? jobs.filter((j) => j._id === jobId) : jobs;
    return [...new Set(source.flatMap((j) => j.stages))];
  }, [jobs, jobId]);

  async function confirmDelete() {
    setDeleting(true);
    try {
      await api.delete(`/applications/${toDelete._id}`);
      setToDelete(null);
      if (data.items.length === 1 && page > 1) update({ page: String(page - 1) });
      else setReloadKey((k) => k + 1);
    } catch (e) {
      setErrors(errList(e));
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  const exportHref = "/api/applications/export?" + new URLSearchParams(Object.entries({ search, jobId, stage }).filter(([, v]) => v));
  const open = (id) => navigate(`/admin/applications/${id}`);

  return (
    <>
      <PageHeader title="Applications" subtitle={`${data.total} ${data.total === 1 ? "application" : "applications"} match your filters.`}>
        <a href={exportHref} className={btnSecondary}><Download size={16} /> Export CSV</a>
      </PageHeader>

      <div className="mb-4 flex flex-col gap-3 md:flex-row">
        <div className="relative md:flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-3 text-muted" />
          <input className={`${inputCls} pl-9`} placeholder="Search by name or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search applications" />
        </div>
        <select className={`${inputCls} md:w-56`} value={jobId} onChange={(e) => update({ jobId: e.target.value, stage: "", page: "" })} aria-label="Filter by job">
          <option value="">All jobs</option>
          {jobs.map((j) => <option key={j._id} value={j._id}>{j.title}</option>)}
        </select>
        <select className={`${inputCls} md:w-48`} value={stage} onChange={(e) => update({ stage: e.target.value, page: "" })} aria-label="Filter by stage">
          <option value="">All stages</option>
          {stageOptions.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="mb-4"><ErrorBox errors={errors} /></div>

      <div className={`${panel} overflow-x-auto`}>
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-subtle text-xs text-muted">
              <th className="px-5 py-3 font-medium">Candidate</th>
              <th className="px-4 py-3 font-medium">Job</th>
              <th className="px-4 py-3 font-medium">Stage</th>
              <th className="px-4 py-3 font-medium">City</th>
              <th className="px-4 py-3 font-medium">Applied</th>
              <th className="w-24 px-4 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.items.map((a) => (
              <tr
                key={a._id}
                tabIndex={0}
                onClick={() => open(a._id)}
                onKeyDown={(e) => e.key === "Enter" && open(a._id)}
                className="group cursor-pointer transition-colors hover:bg-subtle focus:bg-subtle focus:outline-none"
              >
                <td className="px-5 py-3.5">
                  <Link to={`/admin/applications/${a._id}`} onClick={(e) => e.stopPropagation()} className="font-medium group-hover:underline">{a.candidateId?.name}</Link>
                  <p className="text-muted">{a.candidateId?.email}</p>
                </td>
                <td className="px-4 py-3.5">{a.jobId?.title}</td>
                <td className="px-4 py-3.5"><StageBadge stage={a.currentStage} /></td>
                <td className="px-4 py-3.5 text-muted">{a.candidateId?.city || "Not given"}</td>
                <td className="whitespace-nowrap px-4 py-3.5 text-muted">{fmtDate(a.appliedAt)}</td>
                <td className="px-4 py-3.5">
                  <div className="flex items-center justify-end gap-1">
                    <ActionMenu
                      label={`Actions for ${a.candidateId?.name}`}
                      items={[{ label: "Delete application", icon: Trash2, danger: true, onClick: () => setToDelete(a) }]}
                    />
                    <ChevronRight size={16} className="text-muted/60 transition-colors group-hover:text-ink" />
                  </div>
                </td>
              </tr>
            ))}
            {!loading && data.items.length === 0 && (
              <tr><td colSpan={6} className="px-5 py-10 text-center text-muted">No applications match. Clear a filter or change the search.</td></tr>
            )}
            {loading && <tr><td colSpan={6} className="px-5 py-10 text-center text-muted">Loading...</td></tr>}
          </tbody>
        </table>
      </div>

      {data.pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <button className={btnSecondary} disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>Previous</button>
          <span className="text-muted">Page {page} of {data.pages}</span>
          <button className={btnSecondary} disabled={page >= data.pages} onClick={() => update({ page: String(page + 1) })}>Next</button>
        </div>
      )}

      {toDelete && (
        <ConfirmDialog
          title="Delete this application?"
          message={`The application from ${toDelete.candidateId?.name} for ${toDelete.jobId?.title} will be permanently deleted, along with its notes, status history and uploaded resume. This cannot be undone.`}
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  );
}
