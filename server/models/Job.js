import mongoose from "mongoose";

const { Schema } = mongoose;

export const DEFAULT_STAGES = ["New", "Reviewing", "Shortlisted", "Interview", "Hired", "Rejected"];
export const EMPLOYMENT_TYPES = ["Full-time", "Part-time", "Contract", "Internship"];

export const slugify = (text) =>
  String(text).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

// Extra screening questions on application form
const questionSchema = new Schema({
  label: { type: String, required: true, trim: true, maxlength: 300 },
  required: { type: Boolean, default: true },
});

const jobSchema = new Schema(
  {
    title: { type: String, required: [true, "Job title is required"], trim: true, maxlength: 120 },
    slug: { type: String, unique: true, lowercase: true, trim: true }, // auto-generated from title once
    description: { type: String, required: [true, "Description is required"], trim: true },
    location: { type: String, required: [true, "Location is required"], trim: true },
    employmentType: { type: String, enum: EMPLOYMENT_TYPES, default: "Full-time" },
    experienceRequired: { type: String, trim: true, default: "" },
    salaryMin: {
      type: Number,
      min: [0, "Salary cannot be negative"],
      required: [function () { return this.isNew; }, "Minimum salary is required"],
    },
    salaryMax: {
      type: Number,
      min: [0, "Salary cannot be negative"],
      required: [function () { return this.isNew; }, "Maximum salary is required"],
      validate: {
        validator: function (v) { return v == null || this.salaryMin == null || v >= this.salaryMin; },
        message: "Maximum salary must be at least the minimum salary",
      },
    },
    salaryPeriod: { type: String, enum: ["month", "year"], default: "month" },
    status: { type: String, enum: ["Open", "Closed"], default: "Open" },
    stages: {
      type: [String],
      default: () => [...DEFAULT_STAGES],
      set: (list) => list.map((s) => String(s).trim()).filter(Boolean),
      validate: [
        { validator: (list) => list.length >= 2, message: "The pipeline needs at least two stages" },
        {
          validator: (list) => new Set(list.map((s) => s.toLowerCase())).size === list.length,
          message: "Stage names must be unique",
        },
      ],
    },
    questions: { type: [questionSchema], default: [] },
  },
  { timestamps: true }
);

jobSchema.pre("validate", async function () {
  if (this.slug || !this.title) return;
  const base = slugify(this.title) || "job";
  let slug = base;
  let n = 1;
  while (await this.constructor.exists({ slug })) slug = `${base}-${++n}`;
  this.slug = slug;
});

export default mongoose.model("Job", jobSchema);
