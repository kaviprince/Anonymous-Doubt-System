# 🕵️ Anonymously Doubt Asking Portal

A classroom-friendly web app that lets students ask academic doubts **completely anonymously** — with AI-assisted subject tagging, real-time answers, and accountability built in for the rare case of misuse.

**🔗 Live demo:** [anonymous-doubt-asking-s-f37b3.web.app](https://anonymous-doubt-asking-s-f37b3.web.app)

---

## ✨ Why this exists

Many students hesitate to ask questions in class out of fear of judgement or embarrassment. This app removes that barrier: doubts are posted with no name attached, visible in real time to the whole class — while still giving a trusted **Class Incharge** the ability to investigate a *specific* doubt if it's ever reported for misuse.

## 🎯 Features

- 🎓 **Three roles** — Student, Teacher, and Class Incharge, each with their own login
- 🕶️ **True anonymity** — doubts show only as "Student 1", "Student 2", etc., never a real name
- 🔑 **Password-protected, teacher-approved joining** — students request access with a Join Code + Password; teacher approves each one
- 👥 **Live roster & join requests** — teachers see who's asking to join and who's already in, in real time
- 🤖 **AI subject classification** — every doubt is auto-tagged (Math, Physics, etc.) using Google's Gemini API
- 🛡️ **Word-blocklist moderation** — on both student doubts and teacher replies
- 🚩 **Report & reveal** — any doubt can be reported; only then can the Incharge see who posted it
- 🔥 **Daily streaks** — Snapchat-style streak for consistent doubt-asking
- ✏️ **Edit/delete controls** — students can edit/delete their own doubt within 1 hour; teachers can edit/delete replies or doubts anytime
- 📧 **Real auth** — email/password login, email verification, and password reset, all via Firebase Authentication
- 🎨 Clean, vibrant, mobile-friendly UI

## 🧱 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend / Database | Firebase Firestore (real-time NoSQL) |
| Auth | Firebase Authentication |
| Hosting | Firebase Hosting |
| AI | Google Gemini API (subject classification) |
| Fonts | Google Fonts (Kalam, Inter) |

## 🚀 Getting Started (Local Setup)

1. **Clone this repo**
   ```bash
   git clone https://github.com/<your-username>/<your-repo>.git
   cd <your-repo>
   ```

2. **Create a Firebase project**
   - Go to the [Firebase Console](https://console.firebase.google.com)
   - Create a project, enable **Firestore Database** and **Authentication (Email/Password)**

3. **Add your Firebase config**
   - Copy your web app's `firebaseConfig` object
   - Paste it into `firebase-config.js`, replacing the placeholder values

4. **(Optional) Enable AI subject classification**
   - Get a free key from [Google AI Studio](https://aistudio.google.com/apikey)
   - Add it to `ai-config.js` as `GEMINI_API_KEY`

5. **Run locally**
   - This app needs to be served over `http://`, not opened via `file://` (Firebase Auth requires it)
   - Easiest: install the **Live Server** VS Code extension → right-click `login.html` → "Open with Live Server"

6. **Deploy (optional)**
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase deploy --project <your-project-id>
   ```

## 📁 Project Structure

```
├── login.html / student.html / teacher.html / incharge.html   → role entry points
├── group.html                                                  → shared live doubt board
├── *.js                                                         → matching logic per page
├── moderation.js                                                → word-blocklist filter
├── classify.js                                                  → AI subject classification
├── ai-config.js                                                 → shared API key config
├── firebase-config.js                                           → Firebase connection
├── firestore.rules                                               → database security rules
└── style.css                                                    → all styling
```

## ⚠️ Known Limitations

- Identity-hiding is enforced at the **application level**, not via fully field-restricted database rules — see `firestore.rules` for the current (basic) security tier
- No file/photo/PDF attachment support (Firebase Storage now requires a billing account to enable)
- AI features are optional and degrade gracefully if no API key is configured

## 📄 License

This project is open for learning and portfolio use. Feel free to fork and adapt it.

## 🙋 About

Built as a personal learning project exploring full-stack development, Firebase, role-based access control, and practical AI integration in an education-focused app.
