import { useEffect, useRef, useState } from "react";
import { MoreHorizontal, X } from "lucide-react";

/* ---------- Design tokens as class strings ---------- */
const control =
  "w-full rounded-md border border-ink/25 bg-white px-3 text-sm text-ink placeholder:text-muted/70 transition-colors hover:border-ink/40 focus:border-amber focus:outline-none focus:ring-2 focus:ring-amber/30 aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger/20";
export const inputCls = `${control} h-10`;
export const textareaCls = `${control} py-2 leading-relaxed`;

const btn =
  "inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-md px-3.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-amber/60 disabled:opacity-50";
export const btnPrimary = `${btn} bg-amber font-semibold text-ink hover:bg-[#D69412]`;
export const btnSecondary = `${btn} border border-ink/25 bg-white text-ink hover:bg-subtle`;
export const btnQuiet = `${btn} text-ink hover:bg-subtle`;
export const btnDanger = `${btn} bg-danger font-semibold text-white hover:bg-[#852519]`;
export const panel = "rounded-md border border-line bg-white";

/* ---------- Formatting ---------- */
export const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
export const fmtDateTime = (d) =>
  new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
export function formatSalary(job) {
  const { salaryMin: min, salaryMax: max } = job;
  if (min == null && max == null) return "";
  const per = job.salaryPeriod === "year" ? "per year" : "per month";
  if (min == null || max == null || min === max) return `${inr(min ?? max)} ${per}`;
  return `${inr(min)} - ${inr(max)} ${per}`;
}

/* ---------- Forms ---------- */
export function Field({ label, required, hint, error, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">
        {label}
        {required && <span className="text-danger" aria-hidden="true"> *</span>}
      </span>
      {children}
      {error ? (
        <span className="mt-1.5 block text-xs font-medium text-danger">{error}</span>
      ) : (
        hint && <span className="mt-1.5 block text-xs text-muted">{hint}</span>
      )}
    </label>
  );
}

export function ErrorBox({ errors }) {
  if (!errors?.length) return null;
  return (
    <div role="alert" className="rounded-md border border-danger/30 bg-danger/5 p-3 text-sm">
      <p className="font-semibold text-danger">{errors.length > 1 ? "Please fix these issues" : "Something needs attention"}</p>
      <ul className="mt-1 list-disc pl-5">
        {errors.map((e, i) => (
          <li key={i}>{e}</li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- Status badges ---------- */
const stageTone = {
  New: { badge: "bg-[#EFE9D8] text-ink", dot: "bg-ink/50" },
  Reviewing: { badge: "bg-amber/15 text-[#7A4F00]", dot: "bg-amber" },
  Shortlisted: { badge: "bg-amber/30 text-[#6B4300]", dot: "bg-[#C98A0A]" },
  Interview: { badge: "bg-[#E6DCCB] text-ink", dot: "bg-[#8A5A2B]" },
  Hired: { badge: "bg-[#E3EEDD] text-success", dot: "bg-success" },
  Rejected: { badge: "bg-[#F6E4E0] text-danger", dot: "bg-danger" },
};
const fallbackTone = { badge: "bg-subtle text-ink", dot: "bg-muted" };

export function StageBadge({ stage }) {
  const t = stageTone[stage] || fallbackTone;
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-xs font-medium ${t.badge}`}>
      {stage}
    </span>
  );
}

export function JobStatusBadge({ status }) {
  const open = status === "Open";
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 rounded-md px-2 text-xs font-medium ${open ? "bg-[#E3EEDD] text-success" : "bg-subtle text-muted"}`}>
      {status}
    </span>
  );
}

/* ---------- Layout helpers ---------- */
export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  );
}

export function SectionTitle({ children, action }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-base font-semibold">{children}</h2>
      {action}
    </div>
  );
}

/* ---------- Contextual menu ---------- */
export function ActionMenu({ items, label = "More actions" }) {
  const [pos, setPos] = useState(null);
  const btnRef = useRef(null);
  const close = () => setPos(null);

  useEffect(() => {
    if (!pos) return;
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [pos]);

  function toggle(e) {
    e.stopPropagation();
    if (pos) return close();
    const r = btnRef.current.getBoundingClientRect();
    const height = items.length * 38 + 8;
    const top = r.bottom + height + 8 > window.innerHeight ? r.top - height - 4 : r.bottom + 4;
    setPos({ top, right: window.innerWidth - r.right });
  }

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={toggle}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={!!pos}
        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-subtle hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-amber/60"
      >
        <MoreHorizontal size={18} />
      </button>
      {pos && (
        <>
          <div className="fixed inset-0 z-40" onClick={(e) => { e.stopPropagation(); close(); }} />
          <div
            role="menu"
            style={{ top: pos.top, right: pos.right }}
            className="fixed z-50 min-w-48 rounded-md border border-line bg-white py-1 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            {items.map((it) => (
              <button
                key={it.label}
                role="menuitem"
                type="button"
                onClick={() => { close(); it.onClick(); }}
                className={`flex h-9 w-full items-center gap-2.5 px-3 text-left text-sm transition-colors hover:bg-subtle ${it.danger ? "text-danger" : "text-ink"}`}
              >
                {it.icon && <it.icon size={15} />}
                {it.label}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}

/* ---------- Confirmation dialog ---------- */
export function ConfirmDialog({ title, message, confirmLabel = "Delete", busy, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-md bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onCancel} aria-label="Close" className="rounded-md p-1 text-muted hover:bg-subtle hover:text-ink"><X size={18} /></button>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted">{message}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button className={btnSecondary} onClick={onCancel} disabled={busy}>Cancel</button>
          <button className={btnDanger} onClick={onConfirm} disabled={busy}>{busy ? "Deleting..." : confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
