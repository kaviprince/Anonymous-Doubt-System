# Anonymous Doubt Box — Phase 4

Three roles, all with real logins:
- **Student** — signs up, fills a profile (name, roll number required; class/section/year optional), then requests to join a subject with a Join Code + Password. Waits for teacher approval, then posts doubts anonymously.
- **Teacher** — signs up, fills a profile (name, profession, contact), creates subjects. Gets a Join Code + Password (for students) and a separate Incharge Code (for the Class Incharge). Approves/declines join requests, sees a live roster, replies to and can edit/delete doubts — but never sees student identities.
- **Class Incharge** — signs up, links to a subject using the Join Code + Incharge Code. Sees all doubts anonymously by default — identity is only revealed for doubts that have been **Reported**, and can mark them Reviewed once handled.

## Pages

- `login.html` — landing page, choose Student / Teacher / Incharge
- `student.html` + `student.js` — student login, profile setup, request to join a subject
- `teacher.html` + `teacher.js` — teacher login, profile setup, create subjects, view/copy codes, stats
- `incharge.html` + `incharge.js` — incharge login, link to a subject via codes
- `group.html` + `group.js` — the shared doubt board; behavior adapts based on who's viewing (teacher / incharge / accepted student / pending student)
- `moderation.js` — word-blocklist + optional AI toxicity check (Perspective API, not yet configured)
- `classify.js` — optional AI auto subject-tagging (Gemini API, not yet configured)
- `firebase-config.js` — Firebase connection
- `style.css` — all styling

**No longer used, safe to delete:** `join.html`, `join.js` (superseded by student.html), `index.html`, `script.js` (Phase 1 leftovers)

## Firestore structure

```
groups (collection)
  {groupId}
    teacherId, subjectName, joinCode, joinPassword, maxStudents
    inchargeCode, inchargeId (null until an Incharge links)
    createdAt

    joinRequests (subcollection)
      {studentUid}
        studentUid, studentName, studentRoll
        status: "pending" | "accepted" | "rejected"
        requestedAt

    doubts (subcollection)
      {doubtId}
        text, subject, reply, createdAt, repliedAt
        studentUid, studentName, studentRoll   ← hidden, only shown to Incharge on flagged doubts
        flagged, flaggedAt, reviewed

students (collection)
  {uid}: fullName, rollNumber, class, section, year, createdAt

teachers (collection)
  {uid}: fullName, profession, contactNo, createdAt
```

## Important limitation (be upfront about this in your report)

Student identity is hidden from other viewers **at the application/UI level**, not enforced by database security rules (Firestore is in open test-mode for simplicity). A technically skilled person could still query the database directly. For real deployment, this needs proper Firestore Security Rules — a good "future work" item for your report.

## Test it end to end (use 3 separate browsers or logged-out/logged-in cycles)

1. **Teacher**: sign up → profile → create a subject, set Max Students to `2` for testing → copy Code/Password/Incharge code via the Copy buttons
2. **Incharge**: sign up → link using Join Code + Incharge Code
3. **Student A**: sign up → profile (name + roll number) → join using Code + Password → lands on "⏳ Waiting for approval"
4. **Teacher**: open the subject → see the pending request → click **Accept**
5. **Student A**: screen auto-updates to the doubt board (no refresh needed) → post a doubt
6. **Teacher**: reply to the doubt → then edit that reply → confirm it updates
7. **Student A** (or anyone): click **🚩 Report this doubt**
8. **Incharge**: see the 🚩 Reported badge, reveal name + roll number, click **Mark Reviewed**
9. **Teacher**: click **🗑️ Delete** on any doubt → confirm it's removed
10. Try accepting a 3rd student past your Max Students of 2 → **Accept** should be disabled

## Before deploying this publicly

Firestore's "test mode" allows anyone to read/write your database with no restrictions — fine for development, not for a live/public deployment. Look up "Firestore Security Rules" before sharing a real link.

## Optional AI features (not required, ready to enable)

- `moderation.js` — set `PERSPECTIVE_API_KEY` for real AI toxicity detection (Google Perspective API, free)
- `classify.js` — set `GEMINI_API_KEY` for AI auto subject-tagging (Google Gemini API, free)

Both fail gracefully and are skipped silently if no key is set.
