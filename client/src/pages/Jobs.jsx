import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Copy, Pencil, Trash2, Check, Lock, Unlock } from "lucide-react";
import api, { errList } from "../services/api.js";
import {
  ActionMenu, ConfirmDialog, ErrorBox, Field, JobStatusBadge, PageHeader,
  btnPrimary, btnQuiet, btnSecondary, formatSalary, inputCls, panel, textareaCls,
} from "../components/ui.jsx";

const TYPES = ["Full-time", "Part-time", "Contract", "Internship"];

function FormSection({ title, children }) {
  return (
    <fieldset className="space-y-4 border-t border-line pt-5 first:border-t-0 first:pt-0">
      <legend className="mb-3 text-sm font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

function JobForm({ job, onSaved, onCancel }) {
  const [f, setF] = useState({
    title: job?.title || "",
    location: job?.location || "",
    employmentType: job?.employmentType || "Full-time",
    experienceRequired: job?.experienceRequired || "",
    salaryMin: job?.salaryMin ?? "",
    salaryMax: job?.salaryMax ?? "",
    salaryPeriod: job?.salaryPeriod || "month",
    description: job?.description || "",
    questions: job?.questions?.map((q) => ({ _id: q._id, label: q.label, required: q.required })) || [],
  });
  const [errors, setErrors] = useState([]);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const setQ = (i, patch) => setF((p) => ({ ...p, questions: p.questions.map((q, n) => (n === i ? { ...q, ...patch } : q)) }));

  async function save(e) {
    e.preventDefault();
    setErrors([]);
    const min = f.salaryMin === "" ? null : Number(f.salaryMin);
    const max = f.salaryMax === "" ? null : Number(f.salaryMax);
    if (min == null || max == null) return setErrors(["Enter both a minimum and a maximum salary"]);
    if (max < min) return setErrors(["Maximum salary must be at least the minimum salary"]);

    setBusy(true);
    const payload = { ...f, salaryMin: min, salaryMax: max };
    try {
      if (job) await api.put(`/jobs/${job._id}`, payload);
      else await api.post("/jobs", payload);
      onSaved();
    } catch (err) {
      setErrors(errList(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className={`${panel} mb-8 space-y-5 p-6`}>
      <h2 className="text-lg font-semibold">{job ? `Edit ${job.title}` : "New job"}</h2>
      <ErrorBox errors={errors} />

      <FormSection title="Role details">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Job title" required><input className={inputCls} value={f.title} onChange={set("title")} /></Field>
          <Field label="Location" required><input className={inputCls} value={f.location} onChange={set("location")} /></Field>
          <Field label="Employment type">
            <select className={inputCls} value={f.employmentType} onChange={set("employmentType")}>
              {TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Experience requirements"><input className={inputCls} value={f.experienceRequired} onChange={set("experienceRequired")} placeholder="For example: 3+ years in backend development" /></Field>
        </div>
        <Field label="Description" required><textarea className={textareaCls} rows={6} value={f.description} onChange={set("description")} /></Field>
      </FormSection>

      <FormSection title="Offered salary">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Minimum (₹)" required>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">₹</span>
              <input type="number" min="0" className={`${inputCls} pl-7`} value={f.salaryMin} onChange={set("salaryMin")} placeholder="20000" />
            </div>
          </Field>
          <Field label="Maximum (₹)" required>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">₹</span>
              <input type="number" min="0" className={`${inputCls} pl-7`} value={f.salaryMax} onChange={set("salaryMax")} placeholder="25000" />
            </div>
          </Field>
          <Field label="Period">
            <select className={inputCls} value={f.salaryPeriod} onChange={set("salaryPeriod")}>
              <option value="month">Per month</option>
              <option value="year">Per year</option>
            </select>
          </Field>
        </div>
      </FormSection>

      <FormSection title="Screening questions">
        {f.questions.length === 0 && <p className="text-sm text-muted">No questions yet. Candidates will only fill in the standard details.</p>}
        <div className="space-y-2">
          {f.questions.map((q, i) => (
            <div key={i} className="flex items-center gap-3">
              <input className={`${inputCls} min-w-0 flex-1`} value={q.label} onChange={(e) => setQ(i, { label: e.target.value })} placeholder="Question text" aria-label={`Question ${i + 1}`} />
              <label className="flex shrink-0 items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-amber" checked={q.required} onChange={(e) => setQ(i, { required: e.target.checked })} /> Required
              </label>
              <button type="button" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-subtle hover:text-danger" onClick={() => setF((p) => ({ ...p, questions: p.questions.filter((_, n) => n !== i) }))} aria-label={`Remove question ${i + 1}`}>
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
        <button type="button" className={btnSecondary} onClick={() => setF((p) => ({ ...p, questions: [...p.questions, { label: "", required: true }] }))}>
          <Plus size={16} /> Add question
        </button>
      </FormSection>

      <div className="flex items-center gap-2 border-t border-line pt-5">
        <button className={btnPrimary} disabled={busy}>{job ? "Save changes" : "Create job"}</button>
        <button type="button" className={btnSecondary} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function JobRow({ job, copied, onCopy, onEdit, onToggle, onDelete }) {
  const salary = formatSalary(job);
  return (
    <li className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="text-base font-semibold">{job.title}</h3>
        </div>
        <p className="mt-1 text-sm text-muted">
          {job.location}, {job.employmentType}{salary && `, ${salary}`}
        </p>
        <p className="mt-1 text-sm text-muted">
          Apply link: <Link className="underline underline-offset-2 hover:text-ink" to={`/apply/${job.slug}`} target="_blank">/apply/{job.slug}</Link>
        </p>
      </div>

      <Link to={`/admin/applications?jobId=${job._id}`} className="text-right transition-colors hover:text-ink" title="View applications for this job">
        <span className="block text-xl font-semibold tabular-nums leading-tight">{job.applicationCount}</span>
        <span className="text-xs text-muted underline-offset-2 hover:underline">{job.applicationCount === 1 ? "application" : "applications"}</span>
      </Link>

      <div className="flex items-center gap-1">
        <button className={btnQuiet} onClick={onCopy}>
          {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? "Copied" : "Copy link"}
        </button>
        <button className={btnSecondary} onClick={onEdit}><Pencil size={15} /> Edit</button>
        <ActionMenu
          label={`More actions for ${job.title}`}
          items={[
            job.status === "Open"
              ? { label: "Close job", icon: Lock, onClick: onToggle }
              : { label: "Reopen job", icon: Unlock, onClick: onToggle },
            { label: "Delete job", icon: Trash2, danger: true, onClick: onDelete },
          ]}
        />
      </div>
    </li>
  );
}

export default function Jobs() {
  const [jobs, setJobs] = useState([]);
  const [editing, setEditing] = useState(null); // null, "new" or a job
  const [errors, setErrors] = useState([]);
  const [copied, setCopied] = useState("");
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => api.get("/jobs").then((r) => setJobs(r.data)).catch((e) => setErrors(errList(e)));
  useEffect(() => { load(); }, []);

  async function copy(job) {
    await navigator.clipboard.writeText(`${window.location.origin}/apply/${job.slug}`);
    setCopied(job._id);
    setTimeout(() => setCopied(""), 1500);
  }

  async function toggle(job) {
    try {
      await api.put(`/jobs/${job._id}`, { status: job.status === "Open" ? "Closed" : "Open" });
      load();
    } catch (e) {
      setErrors(errList(e));
    }
  }

  async function confirmDelete() {
    setDeleting(true);
    try {
      await api.delete(`/jobs/${toDelete._id}`);
      if (editing && editing !== "new" && editing._id === toDelete._id) setEditing(null);
      setToDelete(null);
      load();
    } catch (e) {
      setErrors(errList(e));
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  const openJobs = jobs.filter((j) => j.status === "Open");
  const closedJobs = jobs.filter((j) => j.status !== "Open");

  const group = (title, list) =>
    list.length > 0 && (
      <section>
        <h2 className="mb-3 text-sm font-semibold">{title} <span className="font-normal text-muted">({list.length})</span></h2>
        <ul className={`${panel} divide-y divide-line`}>
          {list.map((j) => (
            <JobRow
              key={j._id}
              job={j}
              copied={copied === j._id}
              onCopy={() => copy(j)}
              onEdit={() => { setEditing(j); window.scrollTo({ top: 0, behavior: "smooth" }); }}
              onToggle={() => toggle(j)}
              onDelete={() => setToDelete(j)}
            />
          ))}
        </ul>
      </section>
    );

  return (
    <>
      <PageHeader title="Jobs" subtitle={`${openJobs.length} open, ${closedJobs.length} closed`}>
        <button className={btnPrimary} onClick={() => setEditing("new")}><Plus size={16} /> New job</button>
      </PageHeader>

      <div className="mb-4"><ErrorBox errors={errors} /></div>

      {editing && (
        <JobForm
          key={editing === "new" ? "new" : editing._id}
          job={editing === "new" ? null : editing}
          onCancel={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }}
        />
      )}

      <div className="space-y-8">
        {group("Open jobs", openJobs)}
        {group("Closed jobs", closedJobs)}
        {jobs.length === 0 && <p className="text-muted">No jobs yet. Create the first opening.</p>}
      </div>

      {toDelete && (
        <ConfirmDialog
          title={`Delete ${toDelete.title}?`}
          message={
            toDelete.applicationCount > 0
              ? `This permanently deletes the job and its ${toDelete.applicationCount} ${toDelete.applicationCount === 1 ? "application" : "applications"}, including notes, status history and uploaded resumes. The apply link will stop working. This cannot be undone.`
              : "This permanently deletes the job and its apply link. This cannot be undone."
          }
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  );
}
