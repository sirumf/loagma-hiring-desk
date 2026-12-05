import mongoose from "mongoose";

const { Schema } = mongoose;

const stageHistorySchema = new Schema({
  applicationId: { type: Schema.Types.ObjectId, ref: "Application", required: true, index: true },
  previousStage: { type: String, default: null },
  newStage: { type: String, required: true },
  changedAt: { type: Date, default: Date.now },
});

export default mongoose.model("StageHistory", stageHistorySchema);
