import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Download, ExternalLink, FileText, Link2, Pencil, Trash2 } from "lucide-react";
import api, { errList } from "../services/api.js";
import {
  ActionMenu, ConfirmDialog, ErrorBox, SectionTitle, StageBadge,
  btnPrimary, btnSecondary, fmtDate, fmtDateTime, inputCls, panel, textareaCls,
} from "../components/ui.jsx";

const FILE_TYPES = { pdf: "PDF document", doc: "Word document", docx: "Word document" };
const extOf = (name = "") => name.split(".").pop().toLowerCase();
const hostOf = (url) => { try { return new URL(url).hostname; } catch { return url; } };

function Detail({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 break-words text-sm">{children}</dd>
    </div>
  );
}

function Attachment({ icon: Icon, name, meta, children }) {
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-md border border-line p-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-subtle text-muted"><Icon size={20} /></span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{name}</p>
        <p className="text-xs text-muted">{meta}</p>
      </div>
      <div className="flex gap-2">{children}</div>
    </div>
  );
}

export default function ApplicationDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [errors, setErrors] = useState([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [noteToDelete, setNoteToDelete] = useState(null);

  const load = useCallback(
    () => api.get(`/applications/${id}`).then((r) => setData(r.data)).catch((e) => setErrors(errList(e))),
    [id]
  );
  useEffect(() => { load(); }, [load]);

  if (!data) return errors.length ? <ErrorBox errors={errors} /> : <p className="text-muted">Loading application...</p>;

  const { application: app, notes, history, otherApplications } = data;
  const c = app.candidateId;
  const file = app.resumeFile?.path ? app.resumeFile : null;

  async function changeStage(stage) {
    setErrors([]);
    try {
      await api.patch(`/applications/${id}/stage`, { stage });
      await load();
    } catch (e) {
      setErrors(errList(e));
    }
  }

  async function addNote(e) {
    e.preventDefault();
    if (!note.trim()) return;
    setBusy(true);
    setErrors([]);
    try {
      await api.post(`/applications/${id}/notes`, { noteText: note });
      setNote("");
      await load();
    } catch (err) {
      setErrors(errList(err));
    } finally {
      setBusy(false);
    }
  }

  function startEdit(n) {
    setEditingId(n._id);
    setEditText(n.noteText);
  }

  async function saveEdit(e) {
    e.preventDefault();
    if (!editText.trim()) return;
    setBusy(true);
    setErrors([]);
    try {
      await api.put(`/applications/${id}/notes/${editingId}`, { noteText: editText });
      setEditingId(null);
      await load();
    } catch (err) {
      setErrors(errList(err));
    } finally {
      setBusy(false);
    }
  }

  async function removeNote() {
    setBusy(true);
    try {
      await api.delete(`/applications/${id}/notes/${noteToDelete._id}`);
      setNoteToDelete(null);
      await load();
    } catch (err) {
      setErrors(errList(err));
      setNoteToDelete(null);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api.delete(`/applications/${id}`);
      navigate("/admin/applications", { replace: true });
    } catch (e) {
      setErrors(errList(e));
      setConfirming(false);
      setBusy(false);
    }
  }

  return (
    <>
      <Link to="/admin/applications" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft size={16} /> Applications
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{c.name}</h1>
          <p className="mt-0.5 text-sm text-muted">Applied for {app.jobId.title} on {fmtDate(app.appliedAt)}</p>
        </div>
        <div className="flex items-center gap-2">
          <StageBadge stage={app.currentStage} />
          <ActionMenu items={[{ label: "Delete application", icon: Trash2, danger: true, onClick: () => setConfirming(true) }]} />
        </div>
      </div>

      <div className="mb-4"><ErrorBox errors={errors} /></div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <section>
            <SectionTitle>Candidate</SectionTitle>
            <dl className={`${panel} grid gap-x-8 gap-y-5 p-5 sm:grid-cols-2`}>
              <Detail label="Email"><a className="underline underline-offset-2" href={`mailto:${c.email}`}>{c.email}</a></Detail>
              <Detail label="Phone"><a className="underline underline-offset-2" href={`tel:${c.phone}`}>{c.phone}</a></Detail>
              <Detail label="City">{c.city || "Not given"}</Detail>
              <Detail label="Experience">{app.experienceYears != null ? `${app.experienceYears} years` : "Not given"}</Detail>
              <Detail label="LinkedIn">
                {c.linkedinUrl ? (
                  <a className="inline-flex items-center gap-1 underline underline-offset-2" href={c.linkedinUrl} target="_blank" rel="noreferrer">
                    Open profile <ExternalLink size={13} />
                  </a>
                ) : "Not given"}
              </Detail>
              <Detail label="Portfolio">
                {app.portfolioLinks.length === 0 && "Not given"}
                {app.portfolioLinks.map((l) => (
                  <a key={l} className="block truncate underline underline-offset-2" href={l} target="_blank" rel="noreferrer">{l}</a>
                ))}
              </Detail>
            </dl>
          </section>

          <section>
            <SectionTitle>Resume</SectionTitle>
            <div className="space-y-2">
              {file && (
                <Attachment icon={FileText} name={file.originalName || "Resume"} meta={FILE_TYPES[extOf(file.originalName)] || "Uploaded file"}>
                  <a className={btnSecondary} href={file.path} target="_blank" rel="noreferrer"><ExternalLink size={15} /> View</a>
                  <a className={btnSecondary} href={file.path} download={file.originalName || true}><Download size={15} /> Download</a>
                </Attachment>
              )}
              {app.resumeUrl && (
                <Attachment icon={Link2} name={hostOf(app.resumeUrl)} meta="Resume link">
                  <a className={btnSecondary} href={app.resumeUrl} target="_blank" rel="noreferrer"><ExternalLink size={15} /> Open link</a>
                </Attachment>
              )}
              {!file && !app.resumeUrl && <p className="text-sm text-muted">No resume was provided.</p>}
            </div>
          </section>

          <section>
            <SectionTitle>Cover letter</SectionTitle>
            {app.coverLetter ? (
              <div className={`${panel} p-6`}>
                <p className="max-w-prose whitespace-pre-line text-sm leading-7">{app.coverLetter}</p>
              </div>
            ) : (
              <p className="text-sm text-muted">No cover letter provided.</p>
            )}
          </section>

          <section>
            <SectionTitle>Screening answers</SectionTitle>
            {app.answers.length === 0 ? (
              <p className="text-sm text-muted">This job had no screening questions.</p>
            ) : (
              <div className={`${panel} divide-y divide-line`}>
                {app.answers.map((a, i) => (
                  <div key={i} className="p-5">
                    <p className="text-sm font-semibold">{a.question}</p>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{a.answer || <span className="text-muted">No answer</span>}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {otherApplications.length > 0 && (
            <section>
              <SectionTitle>Other applications from this candidate</SectionTitle>
              <ul className={`${panel} divide-y divide-line`}>
                {otherApplications.map((o) => (
                  <li key={o._id}>
                    <Link className="flex items-center justify-between gap-3 px-5 py-3 text-sm transition-colors hover:bg-subtle" to={`/admin/applications/${o._id}`}>
                      <span className="font-medium">{o.jobId?.title}</span>
                      <StageBadge stage={o.currentStage} />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="space-y-8">
          <section>
            <SectionTitle>Hiring stage</SectionTitle>
            <div className={`${panel} p-4`}>
              <select className={inputCls} value={app.currentStage} onChange={(e) => changeStage(e.target.value)} aria-label="Hiring stage">
                {app.jobId.stages.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </section>

          <section>
            <SectionTitle>Internal notes</SectionTitle>
            <div className="rounded-md border border-sand bg-sand/25 p-4">
              <form onSubmit={addNote} className="space-y-2">
                <textarea className={textareaCls} rows={3} maxLength={2000} placeholder="Write a note" value={note} onChange={(e) => setNote(e.target.value)} aria-label="New note" />
                <button className={btnPrimary} disabled={busy || !note.trim()}>Add note</button>
              </form>
              <ul className="mt-4 divide-y divide-sand">
                {notes.length === 0 && <li className="pt-1 text-sm text-muted">No notes yet.</li>}
                {notes.map((n) => (
                  <li key={n._id} className="py-3 first:pt-0 last:pb-0">
                    {editingId === n._id ? (
                      <form onSubmit={saveEdit} className="space-y-2">
                        <textarea className={textareaCls} rows={3} maxLength={2000} value={editText} onChange={(e) => setEditText(e.target.value)} aria-label="Edit note" autoFocus />
                        <div className="flex gap-2">
                          <button className={btnPrimary} disabled={busy || !editText.trim()}>Save</button>
                          <button type="button" className={btnSecondary} onClick={() => setEditingId(null)}>Cancel</button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="whitespace-pre-line text-sm leading-relaxed">{n.noteText}</p>
                          <p className="mt-1 text-xs text-muted">
                            {n.author}, {fmtDateTime(n.createdAt)}{n.editedAt && ", edited"}
                          </p>
                        </div>
                        <ActionMenu
                          label="Note actions"
                          items={[
                            { label: "Edit note", icon: Pencil, onClick: () => startEdit(n) },
                            { label: "Delete note", icon: Trash2, danger: true, onClick: () => setNoteToDelete(n) },
                          ]}
                        />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section>
            <SectionTitle>Status history</SectionTitle>
            <div className={`${panel} p-5`}>
              <ol className="relative ml-1.5 border-l border-line">
                {history.map((h, i) => (
                  <li key={h._id} className="relative pb-5 pl-5 last:pb-0">
                    <span className={`absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full border-2 ${i === 0 ? "border-amber bg-amber" : "border-ink/30 bg-white"}`} />
                    <p className="text-sm">
                      {h.previousStage ? (
                        <>Moved from <span className="font-medium">{h.previousStage}</span> to <span className="font-medium">{h.newStage}</span></>
                      ) : (
                        <>Application received, set to <span className="font-medium">{h.newStage}</span></>
                      )}
                    </p>
                    <p className="text-xs text-muted">{fmtDateTime(h.changedAt)}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </div>
      </div>

      {noteToDelete && (
        <ConfirmDialog
          title="Delete this note?"
          message="The note will be permanently removed for the whole hiring team. This cannot be undone."
          busy={busy}
          onConfirm={removeNote}
          onCancel={() => setNoteToDelete(null)}
        />
      )}

      {confirming && (
        <ConfirmDialog
          title="Delete this application?"
          message={`The application from ${c.name} for ${app.jobId.title} will be permanently deleted, along with its notes, status history and uploaded resume. This cannot be undone.`}
          busy={busy}
          onConfirm={remove}
          onCancel={() => setConfirming(false)}
        />
      )}
    </>
  );
}