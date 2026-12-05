import Job from "../models/Job.js";
import Application from "../models/Application.js";
import { asyncHandler, HttpError } from "../middleware/error.js";
import { deleteApplications } from "../utils/cleanup.js";

const FIELDS = [
  "title", "description", "location", "employmentType",
  "experienceRequired", "salaryMin", "salaryMax", "salaryPeriod", "status", "questions",
];

function pick(body) {
  const data = {};
  for (const f of FIELDS) if (body[f] !== undefined) data[f] = body[f];
  if (Array.isArray(data.questions)) {
    data.questions = data.questions
      .filter((q) => q && String(q.label || "").trim())
      .map((q) => ({ ...(q._id ? { _id: q._id } : {}), label: q.label, required: q.required !== false }));
  }
  return data;
}

export const listJobs = asyncHandler(async (req, res) => {
  const [jobs, counts] = await Promise.all([
    Job.find().sort({ createdAt: -1 }).lean(),
    Application.aggregate([{ $group: { _id: "$jobId", count: { $sum: 1 } } }]),
  ]);
  const byJob = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  res.json(jobs.map((j) => ({ ...j, applicationCount: byJob[String(j._id)] || 0 })));
});

export const getPublicJob = asyncHandler(async (req, res) => {
  const job = await Job.findOne({ slug: req.params.slug }).select("-__v").lean();
  if (!job) throw new HttpError(404, "This job could not be found");
  res.json(job);
});

export const createJob = asyncHandler(async (req, res) => {
  const job = await Job.create(pick(req.body));
  res.status(201).json(job);
});

export const updateJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new HttpError(404, "Job not found");
  const data = pick(req.body);

  job.set(data);
  await job.save();
  res.json(job);
});

export const deleteJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new HttpError(404, "Job not found");
  const deletedApplications = await deleteApplications({ jobId: job._id });
  await job.deleteOne();
  res.json({ deleted: true, deletedApplications });
});
