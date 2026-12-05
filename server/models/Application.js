import mongoose from "mongoose";

const { Schema } = mongoose;

// Note: Editing a job's questions later does not rewrite old application answers.
const answerSchema = new Schema(
  {
    question: { type: String, required: true },
    answer: { type: String, default: "" },
  },
  { _id: false }
);

const applicationSchema = new Schema(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: "Candidate", required: true, index: true },
    jobId: { type: Schema.Types.ObjectId, ref: "Job", required: true, index: true },
    resumeUrl: { type: String, trim: true, default: "" },
    resumeFile: {
      path: { type: String, default: "" },
      originalName: { type: String, default: "" },
    },
    coverLetter: { type: String, trim: true, default: "", maxlength: 5000 },
    portfolioLinks: { type: [String], default: [] },
    experienceYears: { type: Number, min: 0, max: 60 },
    answers: { type: [answerSchema], default: [] },
    // Must be one of the stages in the job's pipeline. Enforced in the controller.
    currentStage: { type: String, required: true, index: true },
    appliedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

// Allows applying to a job only once.
applicationSchema.index({ candidateId: 1, jobId: 1 }, { unique: true });

applicationSchema.pre("validate", function () {
  if (!this.resumeUrl && !this.resumeFile?.path) {
    this.invalidate("resumeUrl", "Provide a resume file or a resume link");
  }
});

export default mongoose.model("Application", applicationSchema);
