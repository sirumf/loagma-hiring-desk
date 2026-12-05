import mongoose from "mongoose";

const { Schema } = mongoose;

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Reuse record if a candidate applies to multiple jobs
const candidateSchema = new Schema(
  {
    name: { type: String, required: [true, "Full name is required"], trim: true, maxlength: 120 },
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      unique: true,
      match: [EMAIL_REGEX, "Enter a valid email address"],
    },
    phone: {
      type: String,
      required: [true, "Phone is required"],
      trim: true,
      validate: {
        validator: (v) => v.replace(/\D/g, "").length >= 7,
        message: "Enter a valid phone number",
      },
    },
    city: { type: String, trim: true, default: "" },
    linkedinUrl: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("Candidate", candidateSchema);
