import mongoose from "mongoose";

const { Schema } = mongoose;

const noteSchema = new Schema(
  {
    applicationId: { type: Schema.Types.ObjectId, ref: "Application", required: true, index: true },
    noteText: { type: String, required: [true, "Note cannot be empty"], trim: true, maxlength: 2000 },
    author: { type: String, trim: true, default: "Hiring Team" },
    editedAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export default mongoose.model("Note", noteSchema);