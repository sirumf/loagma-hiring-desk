import fs from "fs";
import path from "path";
import Application from "../models/Application.js";
import Candidate from "../models/Candidate.js";
import Note from "../models/Note.js";
import StageHistory from "../models/StageHistory.js";
import { UPLOAD_DIR } from "../middleware/upload.js";

export async function deleteApplications(filter) {
  const apps = await Application.find(filter).select("_id candidateId resumeFile").lean();
  if (!apps.length) return 0;
  const ids = apps.map((a) => a._id);

  await Promise.all([
    Note.deleteMany({ applicationId: { $in: ids } }),
    StageHistory.deleteMany({ applicationId: { $in: ids } }),
  ]);
  await Application.deleteMany({ _id: { $in: ids } });

  for (const a of apps) {
    if (a.resumeFile?.path) {
      fs.unlink(path.join(UPLOAD_DIR, path.basename(a.resumeFile.path)), () => {});
    }
  }

  const candidateIds = [...new Set(apps.map((a) => String(a.candidateId)))];
  for (const id of candidateIds) {
    if (!(await Application.exists({ candidateId: id }))) await Candidate.deleteOne({ _id: id });
  }
  return apps.length;
}
