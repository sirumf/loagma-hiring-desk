import { Router } from "express";
import { uploadResume } from "../middleware/upload.js";
import { listJobs, getPublicJob, createJob, updateJob, deleteJob } from "../controllers/jobs.js";
import {
  apply, listApplications, exportApplications, getApplication,
  changeStage, addNote, updateNote, deleteNote, stats, deleteApplication,
} from "../controllers/applications.js";

const router = Router();

// Candidate side
router.get("/jobs/public/:slug", getPublicJob);
router.post("/jobs/:slug/apply", uploadResume, apply);

// Admin side
router.get("/jobs", listJobs);
router.post("/jobs", createJob);
router.put("/jobs/:id", updateJob);
router.delete("/jobs/:id", deleteJob);

router.get("/stats", stats);
router.get("/applications", listApplications);
router.get("/applications/export", exportApplications);
router.get("/applications/:id", getApplication);
router.delete("/applications/:id", deleteApplication);
router.patch("/applications/:id/stage", changeStage);
router.post("/applications/:id/notes", addNote);
router.put("/applications/:id/notes/:noteId", updateNote);
router.delete("/applications/:id/notes/:noteId", deleteNote);

export default router;