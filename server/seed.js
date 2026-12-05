import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import Job from "./models/Job.js";
import Candidate from "./models/Candidate.js";
import Application from "./models/Application.js";
import Note from "./models/Note.js";
import StageHistory from "./models/StageHistory.js";

const DAY = 864e5;

await connectDB();
await Promise.all([Job, Candidate, Application, Note, StageHistory].map((m) => m.deleteMany({})));

const founding = await Job.create({
  title: "Founding Engineer",
  description:
    `This is not a ticket-taking job. You will be the person responsible for Loagma's technology. You will own the apps end to end: keep them running, fix what breaks, and decide what to build next. \n
    You will work directly with the founder and the operations team. When a warehouse worker, delivery driver or customer has a problem, you will understand it and fix it in the product. \n
    Responsibilities: 
      - Build and maintain the Loagma web and mobile apps.
      - Keep all apps stable and fast; fix production issues quickly when orders or deliveries are affected.
      - Plan and build new features based on what the business needs. 
      - Review code from other developers, including AI-written code, and make sure it is tested and safe before it goes live. 
      - Manage releases to the Play Store / App Store and deployments to servers. 
      - Keep the database healthy: backups, performance, data correctness. 
      - Write simple documentation so the system is not dependent on one person.
      - Talk to operations, sales and warehouse staff to understand problems first-hand.`,
  location: "Hyderabad",
  employmentType: "Full-time",
  experienceRequired: "3+ years building production web applications",
  salaryMin: 1800000, salaryMax: 2800000, salaryPeriod: "year",
  status: "Open",
  questions: [
    { label: "Describe a product you built end to end and what you owned.", required: true },
    { label: "Why do you want to work on B2B grocery supply chains?", required: true },
  ],
});

async function addApplication(job, person, stage, daysAgo, extra = {}) {
  const candidate = await Candidate.findOneAndUpdate(
    { email: person.email },
    { $set: person },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  const appliedAt = new Date(Date.now() - daysAgo * DAY);
  const application = await Application.create({
    candidateId: candidate._id,
    jobId: job._id,
    resumeUrl: `https://docs.google.com/document/d/demo-${person.email.split("@")[0]}/edit`,
    coverLetter: extra.coverLetter || "",
    portfolioLinks: extra.portfolioLinks || [],
    experienceYears: extra.experienceYears,
    answers: job.questions.map((q) => ({
      question: q.label,
      answer: "This is demo data. The candidate would describe their experience here.",
    })),
    currentStage: stage,
    appliedAt,
  });

  const first = job.stages[0];
  const path = [first];
  if (stage !== first) {
    if (stage === "Rejected") path.push(job.stages[1], "Rejected");
    else path.push(...job.stages.slice(1, job.stages.indexOf(stage) + 1));
  }
  const history = path.map((newStage, i) => ({
    applicationId: application._id,
    previousStage: i === 0 ? null : path[i - 1],
    newStage,
    changedAt: new Date(appliedAt.getTime() + i * DAY * 0.7),
  }));
  await StageHistory.insertMany(history);

  for (const text of extra.notes || []) {
    await Note.create({
      applicationId: application._id,
      noteText: text,
      createdAt: new Date(appliedAt.getTime() + DAY),
    });
  }
  return application;
}

await addApplication(founding, { name: "Ananya Reddy", email: "ananya.reddy@example.com", phone: "+91 98480 11223", city: "Hyderabad", linkedinUrl: "https://linkedin.com/in/ananya-demo" }, "Shortlisted", 9, {
  experienceYears: 5, portfolioLinks: ["https://github.com/ananya-demo"],
  coverLetter: "I have spent five years building ordering and inventory systems and would like to do it at an earlier stage.",
  notes: ["Strong system design answers. Worth a technical round.", "Referred by a current team member."],
});
await addApplication(founding, { name: "Rohit Verma", email: "rohit.verma@example.com", phone: "+91 99890 44556", city: "Bengaluru", linkedinUrl: "https://linkedin.com/in/rohit-demo" }, "Reviewing", 6, {
  experienceYears: 3, portfolioLinks: ["https://rohit.dev"],
});
await addApplication(founding, { name: "Sneha Kulkarni", email: "sneha.kulkarni@example.com", phone: "+91 90000 77889", city: "Pune" }, "New", 2, { experienceYears: 2 });
await addApplication(founding, { name: "Imran Sheikh", email: "imran.sheikh@example.com", phone: "+91 98765 12345", city: "Hyderabad" }, "Rejected", 12, {
  experienceYears: 1, notes: ["Not enough production experience for a founding role."],
});
await addApplication(founding, { name: "Priya Nair", email: "priya.nair@example.com", phone: "+91 97000 33221", city: "Chennai" }, "Interview", 8, {
  experienceYears: 6, portfolioLinks: ["https://github.com/priya-demo", "https://priya.dev"],
  notes: ["Interview booked for Friday."],
});

console.log("Seeded 1 jobs and 5 applications.");
await mongoose.disconnect();
