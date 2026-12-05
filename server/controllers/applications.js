import fs from "fs";
import mongoose from "mongoose";
import Job from "../models/Job.js";
import Candidate, { EMAIL_REGEX } from "../models/Candidate.js";
import Application from "../models/Application.js";
import Note from "../models/Note.js";
import StageHistory from "../models/StageHistory.js";
import { asyncHandler, HttpError } from "../middleware/error.js";
import { deleteApplications } from "../utils/cleanup.js";

const clean = (v) => (typeof v === "string" ? v.trim() : "");
const parse = (v, fallback) => {
  try { return v ? JSON.parse(v) : fallback; } catch { return fallback; }
};
const isUrl = (v) => {
  try { return ["http:", "https:"].includes(new URL(v).protocol); } catch { return false; }
};
const removeFile = (file) => file && fs.unlink(file.path, () => {});
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const validId = (id) => mongoose.isValidObjectId(id);

// ---------- Candidate side: submit an application ----------
export const apply = asyncHandler(async (req, res) => {
  try {
    const job = await Job.findOne({ slug: req.params.slug });
    if (!job) throw new HttpError(404, "This job could not be found");
    if (job.status !== "Open") throw new HttpError(400, "This position is no longer accepting applications");

    const b = req.body;
    const errors = [];
    const name = clean(b.name);
    const email = clean(b.email).toLowerCase();
    const phone = clean(b.phone);
    const city = clean(b.city);
    const linkedinUrl = clean(b.linkedinUrl);
    const resumeUrl = clean(b.resumeUrl);
    const coverLetter = clean(b.coverLetter);
    const expRaw = clean(b.experienceYears);
    const experienceYears = expRaw === "" ? undefined : Number(expRaw);
    const portfolioLinks = parse(b.portfolioLinks, []).map(clean).filter(Boolean);
    const answerInput = parse(b.answers, {});

    if (!name) errors.push("Full name is required");
    if (!city) errors.push("City is required");
    if (expRaw === "") errors.push("Years of experience is required");
    if (!EMAIL_REGEX.test(email)) errors.push("Enter a valid email address");
    if (phone.replace(/\D/g, "").length < 7) errors.push("Enter a valid phone number");
    if (linkedinUrl && !isUrl(linkedinUrl)) errors.push("LinkedIn must be a valid link starting with http");
    if (resumeUrl && !isUrl(resumeUrl)) errors.push("Resume link must be a valid link starting with http");
    if (!resumeUrl && !req.file) errors.push("Upload a resume or provide a resume link");
    if (portfolioLinks.some((l) => !isUrl(l))) errors.push("Every portfolio link must start with http");
    if (expRaw !== "" && (Number.isNaN(experienceYears) || experienceYears < 0 || experienceYears > 60)) {
      errors.push("Experience must be a number between 0 and 60");
    }

    const answers = job.questions.map((q) => {
      const answer = clean(answerInput[q._id]);
      if (q.required && !answer) errors.push(`Please answer: ${q.label}`);
      return { question: q.label, answer };
    });

    if (errors.length) throw new HttpError(400, "Please fix the following", errors);

    // Reuse the candidate profile if this email has applied before.
    let candidate = await Candidate.findOne({ email });
    if (candidate) candidate.set({ name, phone, city, linkedinUrl });
    else candidate = new Candidate({ name, email, phone, city, linkedinUrl });
    await candidate.save();

    if (await Application.exists({ candidateId: candidate._id, jobId: job._id })) {
      throw new HttpError(409, "You have already applied for this position");
    }

    const startStage = job.stages[0];
    const application = await Application.create({
      candidateId: candidate._id,
      jobId: job._id,
      resumeUrl,
      resumeFile: req.file
        ? { path: `/uploads/${req.file.filename}`, originalName: req.file.originalname }
        : undefined,
      coverLetter,
      portfolioLinks,
      experienceYears,
      answers,
      currentStage: startStage,
    });

    try {
      await StageHistory.create({ applicationId: application._id, previousStage: null, newStage: startStage });
    } catch (e) {
      await Application.deleteOne({ _id: application._id });
      throw e;
    }

    res.status(201).json({ id: application._id, message: "Application submitted" });
  } catch (err) {
    removeFile(req.file);
    throw err;
  }
});

// ---------- Admin side ----------
async function buildFilter(query) {
  const { search = "", jobId, stage } = query;
  const filter = {};
  if (jobId && validId(jobId)) filter.jobId = jobId;
  if (stage) filter.currentStage = stage;
  if (search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), "i");
    const ids = await Candidate.find({ $or: [{ name: rx }, { email: rx }] }).distinct("_id");
    filter.candidateId = { $in: ids };
  }
  return filter;
}

export const listApplications = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 15));
  const filter = await buildFilter(req.query);

  const [items, total] = await Promise.all([
    Application.find(filter)
      .sort({ appliedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("candidateId", "name email phone city")
      .populate("jobId", "title slug")
      .lean(),
    Application.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

export const exportApplications = asyncHandler(async (req, res) => {
  const filter = await buildFilter(req.query);
  const apps = await Application.find(filter)
    .sort({ appliedAt: -1 })
    .populate("candidateId", "name email phone city linkedinUrl")
    .populate("jobId", "title")
    .lean();

  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const origin = `${req.protocol}://${req.get("host")}`;
  const header = ["Name", "Email", "Phone", "City", "Job", "Stage", "Experience (years)", "Resume", "LinkedIn", "Portfolio", "Applied"];
  const rows = apps.map((a) => [
    a.candidateId?.name, a.candidateId?.email, a.candidateId?.phone, a.candidateId?.city,
    a.jobId?.title, a.currentStage, a.experienceYears,
    a.resumeUrl || (a.resumeFile?.path ? origin + a.resumeFile.path : ""),
    a.candidateId?.linkedinUrl, a.portfolioLinks.join(" "),
    new Date(a.appliedAt).toISOString(),
  ]);

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="applications.csv"');
  res.send([header, ...rows].map((r) => r.map(esc).join(",")).join("\r\n"));
});

export const getApplication = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!validId(id)) throw new HttpError(404, "Application not found");
  const application = await Application.findById(id).populate("candidateId").populate("jobId").lean();
  if (!application) throw new HttpError(404, "Application not found");

  const [notes, history, otherApplications] = await Promise.all([
    Note.find({ applicationId: id }).sort({ createdAt: -1 }).lean(),
    StageHistory.find({ applicationId: id }).sort({ changedAt: -1, _id: -1 }).lean(),
    Application.find({ candidateId: application.candidateId._id, _id: { $ne: id } })
      .populate("jobId", "title")
      .select("jobId currentStage appliedAt")
      .lean(),
  ]);
  res.json({ application, notes, history, otherApplications });
});

export const changeStage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!validId(id)) throw new HttpError(404, "Application not found");
  const application = await Application.findById(id).populate("jobId", "stages");
  if (!application) throw new HttpError(404, "Application not found");

  const stage = clean(req.body.stage);
  if (!application.jobId.stages.includes(stage)) {
    throw new HttpError(400, `"${stage}" is not a stage in this job's pipeline`);
  }
  if (stage === application.currentStage) throw new HttpError(400, "The application is already in this stage");

  const previousStage = application.currentStage;
  application.currentStage = stage;
  await application.save();
  try {
    await StageHistory.create({ applicationId: application._id, previousStage, newStage: stage });
  } catch (e) {
    application.currentStage = previousStage;
    await application.save();
    throw e;
  }
  res.json({ currentStage: stage });
});

export const addNote = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!validId(id) || !(await Application.exists({ _id: id }))) throw new HttpError(404, "Application not found");
  const note = await Note.create({ applicationId: id, noteText: req.body.noteText });
  res.status(201).json(note);
});

export const stats = asyncHandler(async (req, res) => {
  const match = validId(req.query.jobId) ? { jobId: new mongoose.Types.ObjectId(req.query.jobId) } : {};
  const [rows, recent] = await Promise.all([
    Application.aggregate([{ $match: match }, { $group: { _id: "$currentStage", count: { $sum: 1 } } }]),
    Application.find(match)
      .sort({ appliedAt: -1 })
      .limit(5)
      .populate("candidateId", "name email")
      .populate("jobId", "title")
      .lean(),
  ]);
  res.json({
    total: rows.reduce((sum, r) => sum + r.count, 0),
    byStage: Object.fromEntries(rows.map((r) => [r._id, r.count])),
    recent,
  });
});

export const deleteApplication = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!validId(id)) throw new HttpError(404, "Application not found");
  const count = await deleteApplications({ _id: id });
  if (!count) throw new HttpError(404, "Application not found");
  res.json({ deleted: true });
});

// Loads a note and confirms it belongs to the application in the URL.
async function findNote(req) {
  const { id, noteId } = req.params;
  if (!validId(id) || !validId(noteId)) throw new HttpError(404, "Note not found");
  const note = await Note.findOne({ _id: noteId, applicationId: id });
  if (!note) throw new HttpError(404, "Note not found");
  return note;
}

export const updateNote = asyncHandler(async (req, res) => {
  const note = await findNote(req);
  const text = clean(req.body.noteText);
  if (!text) throw new HttpError(400, "Note cannot be empty");
  if (text !== note.noteText) {
    note.noteText = text;
    note.editedAt = new Date();
    await note.save();
  }
  res.json(note);
});

export const deleteNote = asyncHandler(async (req, res) => {
  const note = await findNote(req);
  await note.deleteOne();
  res.json({ deleted: true });
});