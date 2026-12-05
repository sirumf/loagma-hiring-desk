# Loagma Hiring Desk

A small applicant tracking system for Loagma B2B Wholesale Grocery. It has two sides that share one API and one database:
**Candidate side:** a public application page for each job opening.
**Hiring team side:** an admin panel to review applications, move candidates through hiring stages, keep internal notes and manage job openings.

Built with React (Vite), Tailwind CSS, Node.js, Express and MongoDB (Mongoose).

## Prerequisites

1. Node.js 18.18 or newer (Node 20 LTS recommended). Check with `node -v`.
2. npm (installed with Node). Check with `npm -v`.
3. MongoDB Community Server running locally on port 27017
4. Git To clone the repository.

## Setup

**Get the code**
```bash
git clone <(https://github.com/sirumf/loagma-hiring-desk.git>
cd loagma-hiring-desk
```

**Install dependencies**
Run this once, from the project root folder (the one that contains client and server):
```bash
npm run install:all
```

**Set up the database**
Install MongoDB Community Server from https://www.mongodb.com/try/download/community and leave it running on the default port 27017.

**Create the environment file**
The .env file holds your own database connection and is not stored in the repository.

*macOS or Linux:*
```bash
cp server/.env.example server/.env
```
*Windows (Command Prompt):*
```bat
copy server\.env.example server\.env
```
Open server/.env and set
```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/loagma_hiring_desk
```

**Load demo data (optional)**
Seeding is optional. It fills the app with sample data so you can explore it straight away:
```bash
npm run seed
```
- It creates three jobs (Founding Engineer, AI Engineer and a closed Sales Executive) and ten fictional applications with notes and status history.
- Important: seeding deletes all existing jobs, candidates, applications, notes and history before loading the demo data. Only run it on a database you are happy to reset.
- If you skip seeding, the app starts empty. Open the admin panel, go to Jobs, create a job, and use its apply link to submit your own test application.

**Start the application**
```bash
npm run dev
```
This starts the API and the web app together. Keep the terminal open while using the app and stop it with Ctrl + C. You should see MongoDB connected followed by API running on http://localhost:5000.

**Where to find everything**
- Admin panel:	http://localhost:5173/admin
- Candidate application page:	http://localhost:5173/apply/<job-slug>
- API: http://localhost:5000/api

*Admin panel.*
There is no login. Open /admin in the browser. The root address http://localhost:5173 also redirects there. The sidebar has three sections:
- Dashboard: application totals and a count for every hiring stage.
- Applications: search by name or email, filter by job and stage, open an application, change its stage, add, edit or delete internal notes, view status history, delete an application, and export the list as CSV.
- Jobs: create, edit, close, reopen and delete job openings, and copy each job's apply link.

*Candidate application pages.* 
Every job has its own page at /apply/<job-slug>. The slug is generated from the job title when the job is created. 
For example:
http://localhost:5173/apply/founding-engineer
http://localhost:5173/apply/ai-engineer
http://localhost:5173/apply/sales-executive (closed in the demo data, so it shows a closed message)
To get the link for any job, go to Jobs in the admin panel and choose Copy link. A closed job still has a page, but it does not accept applications.

**Trying the full flow**
- Open the apply page for an open job and submit an application. Upload a resume or paste a resume link.
- Open the admin panel. The new application appears on the Dashboard and in Applications.
- Open it, change the stage, and add a note.
