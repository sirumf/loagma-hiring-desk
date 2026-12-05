import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { CheckCircle2, FileText, X, MapPin, Briefcase, Clock, IndianRupee } from "lucide-react";
import api, { errList } from "../services/api.js";
import Brand from "../components/Brand.jsx";
import { ErrorBox, Field, btnPrimary, btnSecondary, formatSalary, inputCls, panel, textareaCls } from "../components/ui.jsx";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const empty = { name: "", email: "", phone: "", city: "", experienceYears: "", linkedinUrl: "", resumeUrl: "", coverLetter: "", portfolio: "" };

function Shell({ children, hero }) {
  return (
    <div className="min-h-screen">
      <header className="bg-ink px-5 py-3.5 text-sand">
        <div className="mx-auto max-w-3xl"><Brand subtitle="B2B Wholesale Grocery" /></div>
      </header>
      {hero}
      <main className="mx-auto max-w-3xl px-5 py-8">{children}</main>
    </div>
  );
}

function Meta({ icon: Icon, children }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <Icon size={16} className="text-muted" />
      {children}
    </span>
  );
}

function FormSection({ title, children }) {
  return (
    <section className="space-y-4 border-t border-line pt-6 first:border-t-0 first:pt-0">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default function ApplyPage() {
  const { slug } = useParams();
  const fileRef = useRef(null);
  const [job, setJob] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState(empty);
  const [answers, setAnswers] = useState({});
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    api.get(`/jobs/public/${slug}`).then((r) => setJob(r.data)).catch((e) => setLoadError(errList(e)[0]));
  }, [slug]);

  const clearError = (key) => setFieldErrors((fe) => (fe[key] ? { ...fe, [key]: undefined } : fe));
  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    clearError(k);
    if (k === "resumeUrl") clearError("resume");
  };

  function chooseFile(e) {
    setFile(e.target.files[0] || null);
    clearError("resume");
  }

  function removeFile() {
    setFile(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  function validate() {
    const fe = {};
    const exp = form.experienceYears.trim();
    if (!form.name.trim()) fe.name = "Full name is required";
    if (!EMAIL.test(form.email.trim())) fe.email = "Enter a valid email address";
    if (form.phone.replace(/\D/g, "").length < 7) fe.phone = "Enter a valid phone number";
    if (!form.city.trim()) fe.city = "City is required";
    if (exp === "") fe.experienceYears = "Years of experience is required";
    else if (Number(exp) < 0 || Number(exp) > 60) fe.experienceYears = "Years of experience must be between 0 and 60";
    if (!file && !form.resumeUrl.trim()) fe.resume = "Upload a resume or provide a resume link";
    else if (file && file.size > 5 * 1024 * 1024) fe.resume = "Resume must be 5 MB or smaller";
    job.questions.forEach((q) => {
      if (q.required && !(answers[q._id] || "").trim()) fe[`q_${q._id}`] = `Please answer: ${q.label}`;
    });
    return fe;
  }

  async function submit(e) {
    e.preventDefault();
    const fe = validate();
    const messages = Object.values(fe);
    if (messages.length) {
      setFieldErrors(fe);
      setErrors(messages);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const fd = new FormData();
    ["name", "email", "phone", "city", "experienceYears", "linkedinUrl", "resumeUrl", "coverLetter"].forEach((k) => fd.append(k, form[k]));
    fd.append("portfolioLinks", JSON.stringify(form.portfolio.split("\n").map((s) => s.trim()).filter(Boolean)));
    fd.append("answers", JSON.stringify(answers));
    if (file) fd.append("resume", file);

    setBusy(true);
    setErrors([]);
    setFieldErrors({});
    try {
      await api.post(`/jobs/${slug}/apply`, fd);
      setDone(true);
      window.scrollTo({ top: 0 });
    } catch (err) {
      setErrors(errList(err));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setBusy(false);
    }
  }

  if (loadError) return <Shell><ErrorBox errors={[loadError]} /></Shell>;
  if (!job) return <Shell><p className="text-muted">Loading...</p></Shell>;

  if (done) {
    return (
      <Shell>
        <div className={`${panel} p-10 text-center`}>
          <CheckCircle2 size={40} className="mx-auto text-success" />
          <h1 className="mt-3 text-2xl font-semibold">Application received</h1>
          <p className="mx-auto mt-2 max-w-md text-muted">
            Thank you, {form.name.trim().split(" ")[0]}. We have your application for {job.title}. The hiring team will review it and contact you if there is a fit.
          </p>
        </div>
      </Shell>
    );
  }

  const salary = formatSalary(job);
  const hero = (
    <section className="border-b border-line bg-white">
      <div className="mx-auto max-w-3xl px-5 py-8">
        <h1 className="text-3xl font-semibold">{job.title}</h1>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
          <Meta icon={MapPin}>{job.location}</Meta>
          <Meta icon={Briefcase}>{job.employmentType}</Meta>
          {job.experienceRequired && <Meta icon={Clock}>{job.experienceRequired}</Meta>}
          {salary && <Meta icon={IndianRupee}>{salary}</Meta>}
        </div>
      </div>
    </section>
  );

  const resumeInvalid = !!fieldErrors.resume;

  return (
    <Shell hero={hero}>
      <section className="mb-8">
        <h2 className="text-base font-semibold">About the role</h2>
        <p className="mt-3 whitespace-pre-line text-sm leading-7">{job.description}</p>
      </section>

      {job.status !== "Open" ? (
        <div className="rounded-md border border-line bg-subtle p-4 text-sm font-medium">This position is closed and is no longer accepting applications.</div>
      ) : (
        <form onSubmit={submit} noValidate className={`${panel} space-y-6 p-6`}>
          <h2 className="text-xl font-semibold">Apply for this role</h2>
          <ErrorBox errors={errors} />

          <FormSection title="Your details">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" required error={fieldErrors.name}><input className={inputCls} aria-invalid={!!fieldErrors.name} value={form.name} onChange={set("name")} autoComplete="name" /></Field>
              <Field label="Email" required error={fieldErrors.email}><input type="email" className={inputCls} aria-invalid={!!fieldErrors.email} value={form.email} onChange={set("email")} autoComplete="email" /></Field>
              <Field label="Phone" required error={fieldErrors.phone}><input type="tel" className={inputCls} aria-invalid={!!fieldErrors.phone} value={form.phone} onChange={set("phone")} autoComplete="tel" /></Field>
              <Field label="City" required error={fieldErrors.city}><input className={inputCls} aria-invalid={!!fieldErrors.city} value={form.city} onChange={set("city")} autoComplete="address-level2" /></Field>
              <Field label="Years of experience" required error={fieldErrors.experienceYears}><input type="number" min="0" max="60" className={inputCls} aria-invalid={!!fieldErrors.experienceYears} value={form.experienceYears} onChange={set("experienceYears")} /></Field>
              <Field label="LinkedIn profile"><input type="url" className={inputCls} value={form.linkedinUrl} onChange={set("linkedinUrl")} placeholder="https://linkedin.com/in/..." /></Field>
            </div>
          </FormSection>

          <FormSection title="Resume">
            <p className="text-sm text-muted">Upload a file or paste a link. One of the two is required.</p>
            <div>
              <p className="mb-1.5 text-sm font-medium">Upload resume</p>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => fileRef.current?.click()} className={`${btnSecondary} cursor-pointer hover:border-ink/50`}>
                  Choose file
                </button>
                {file ? (
                  <span className="flex min-w-0 items-center gap-2 rounded-md border border-line bg-subtle py-1 pl-3 pr-1 text-sm">
                    <FileText size={16} className="shrink-0 text-muted" />
                    <span className="truncate">{file.name}</span>
                    <button type="button" onClick={removeFile} aria-label="Remove selected file" title="Remove file" className="cursor-pointer rounded-md p-1.5 text-muted transition-colors hover:bg-white hover:text-ink">
                      <X size={16} />
                    </button>
                  </span>
                ) : (
                  <span className="text-sm text-muted">No file chosen</span>
                )}
                <input ref={fileRef} type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={chooseFile} />
              </div>
              <p className="mt-1.5 text-xs text-muted">PDF, DOC or DOCX, up to 5 MB</p>
            </div>
            <Field label="Resume link" hint="Set General Access to Anyone with the link, role: Viewer" error={fieldErrors.resume}>
              <input type="url" className={inputCls} aria-invalid={resumeInvalid} value={form.resumeUrl} onChange={set("resumeUrl")} placeholder="https://docs.google.com/..." />
            </Field>
          </FormSection>

          <FormSection title="Cover letter and links">
            <Field label="Cover letter"><textarea className={textareaCls} rows={5} maxLength={5000} value={form.coverLetter} onChange={set("coverLetter")} /></Field>
            <Field label="Portfolio links" hint="One link per line"><textarea className={textareaCls} rows={3} value={form.portfolio} onChange={set("portfolio")} placeholder="https://github.com/you" /></Field>
          </FormSection>

          {job.questions.length > 0 && (
            <FormSection title="Questions">
              {job.questions.map((q) => (
                <Field key={q._id} label={q.label} required={q.required} error={fieldErrors[`q_${q._id}`]}>
                  <textarea
                    className={textareaCls}
                    rows={4}
                    aria-invalid={!!fieldErrors[`q_${q._id}`]}
                    value={answers[q._id] || ""}
                    onChange={(e) => { setAnswers((a) => ({ ...a, [q._id]: e.target.value })); clearError(`q_${q._id}`); }}
                  />
                </Field>
              ))}
            </FormSection>
          )}

          <div className="border-t border-line pt-6">
            <button className={`${btnPrimary} h-10 px-6`} disabled={busy}>{busy ? "Submitting..." : "Submit application"}</button>
          </div>
        </form>
      )}
    </Shell>
  );
}
