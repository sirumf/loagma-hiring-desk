# Assumptions

1. No login or authentication is required, as specified in the assignment brief.
2. The admin panel can be accessed by navigating to /admin in the browser URL.
3. Candidate application pages are separate from the admin panel and can be accessed through job-specific URLs (/apply/job-slug).
4. The candidate application form is a local implementation based on Loagma's existing Founding Engineer application page.
5. If the optional demo data is loaded, the Founding Engineer position is seeded with the two questions from the existing application page. Jobs created in the admin panel can define their own screening questions.
6. A candidate is identified by their email address, matched case-insensitively.
7. If an existing candidate applies again, their profile is updated with the latest submitted details.
8. A candidate can apply for multiple jobs. Each application is stored separately and linked to the relevant candidate and job. A candidate cannot apply to the same job twice.
9. Resume details, cover letters, application status, notes, and stage history belong to the individual application.
10. The system supports multiple job listings.
11. New jobs are created with an Open status and can be closed or reopened from the Jobs section.
12. Closing a job prevents new applications but preserves its existing applications and records. Deleting a job permanently deletes the job and all of its applications, notes and stage history.
13. Internal notes are associated with individual applications and can be added, edited and deleted. They are visible only in the admin panel.
14. Application and stage updates are reflected when the admin reloads the page. Real-time updates are not implemented.
15. Uploaded resumes are stored locally in server/uploads. A production deployment would use object storage.
16. No real emails are sent.
17. The application runs locally and is not deployed.
18. The local candidate form and admin panel use the same backend and database. Direct integration with Loagma's existing live application form is outside the scope of this assignment.
19. The candidate must provide either a resume file (PDF, DOC or DOCX, up to 5 MB) or a resume link. A cover letter, LinkedIn profile and portfolio links are optional. City and years of experience are required.
20. The hiring pipeline is fixed and identical for every job: New, Reviewing, Shortlisted, Interview, Hired and Rejected. Every stage change is recorded in the application's stage history.
21. Each job stores an offered salary range in rupees, per month or per year.
22. Notes have a fixed author, "Hiring Team", because there are no user accounts.