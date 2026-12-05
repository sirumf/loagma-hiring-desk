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
    "Loagma is a B2B wholesale grocery platform. As a founding engineer you will own large parts of our product end to end: ordering, inventory, supplier tools and the systems behind them.\n\nYou will work directly with the founders, ship weekly and make the architecture decisions that the rest of the team builds on.",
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

const aiEngineer = await Job.create({
  title: "AI Engineer",
  description: "Build demand forecasting and catalogue matching models that help our buyers order the right stock.",
  location: "Hyderabad",
  employmentType: "Full-time",
  experienceRequired: "2+ years in applied machine learning",
  salaryMin: 1200000, salaryMax: 2000000, salaryPeriod: "year",
  status: "Open",
  questions: [{ label: "Which model have you shipped to production, and how did you measure it?", required: true }],
});

const sales = await Job.create({
  title: "Sales Executive",
  description: "Onboard kirana stores and restaurants onto Loagma and grow their monthly orders.",
  location: "Hyderabad",
  employmentType: "Full-time",
  experienceRequired: "1+ year in field sales",
  salaryMin: 20000, salaryMax: 25000, salaryPeriod: "month",
  status: "Closed",
  questions: [],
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

// Same person applying to a second job reuses the same candidate profile.
await addApplication(aiEngineer, { name: "Ananya Reddy", email: "ananya.reddy@example.com", phone: "+91 98480 11223", city: "Hyderabad", linkedinUrl: "https://linkedin.com/in/ananya-demo" }, "New", 1, { experienceYears: 5 });
await addApplication(aiEngineer, { name: "Karthik Rao", email: "karthik.rao@example.com", phone: "+91 98111 90909", city: "Hyderabad" }, "Reviewing", 4, {
  experienceYears: 4, portfolioLinks: ["https://github.com/karthik-demo"],
});
await addApplication(aiEngineer, { name: "Meera Joshi", email: "meera.joshi@example.com", phone: "+91 98222 10101", city: "Mumbai" }, "Shortlisted", 5, { experienceYears: 3 });

await addApplication(sales, { name: "Vikram Singh", email: "vikram.singh@example.com", phone: "+91 98333 20202", city: "Hyderabad" }, "Hired", 30, { experienceYears: 2 });
await addApplication(sales, { name: "Farah Khan", email: "farah.khan@example.com", phone: "+91 98444 30303", city: "Secunderabad" }, "Reviewing", 20, { experienceYears: 1 });

console.log("Seeded 3 jobs and 10 applications.");
await mongoose.disconnect();
