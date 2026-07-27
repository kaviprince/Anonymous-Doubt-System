// --- AI Auto Subject Classification (Google Gemini API — free tier) ---
// Get your free key from https://aistudio.google.com/apikey
const GEMINI_API_KEY = "YOUR_GEMINI_API_KEY";

const SUBJECT_OPTIONS = [
  "Math", "Physics", "Chemistry", "Biology",
  "Computer Science", "English", "History", "Other"
];

// Returns a subject string from SUBJECT_OPTIONS, or "Other" if classification fails/unavailable
async function classifySubject(doubtText) {
  if (!GEMINI_API_KEY || GEMINI_API_KEY === "YOUR_GEMINI_API_KEY") {
    console.warn("Gemini API key not set — skipping auto-classification.");
    return "Other";
  }

  const prompt = `Classify the following student doubt into exactly one of these subjects: ${SUBJECT_OPTIONS.join(", ")}.
Respond with ONLY the subject name, nothing else.

Doubt: "${doubtText}"`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      }
    );

    const data = await response.json();
    const rawAnswer = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    // Match the AI's answer to one of our known subjects (safety check)
    const matched = SUBJECT_OPTIONS.find(
      s => rawAnswer && rawAnswer.toLowerCase().includes(s.toLowerCase())
    );

    return matched || "Other";
  } catch (err) {
    console.error("Gemini classification error:", err);
    return "Other"; // fail gracefully — never block a doubt from posting
  }
}
