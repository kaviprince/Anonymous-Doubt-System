// --- Layer 1: Simple word-blocklist filter (instant, free, no API needed) ---
// This is a starter list — add more words as needed for your context.
const BLOCKED_WORDS = [
  "idiot", "stupid", "dumb", "hate you", "kill", "sex", "porn",
  "fuck", "shit", "bitch", "asshole", "bastard", "slut", "whore"
  // Add more words here as needed. Keep them lowercase.
];

function containsBadWords(text) {
  const lower = text.toLowerCase();
  return BLOCKED_WORDS.some(word => lower.includes(word));
}

// --- Layer 2: Real AI toxicity detection (Google Perspective API) ---
// Get a free key from https://console.cloud.google.com (enable "Perspective Comment Analyzer API")
const PERSPECTIVE_API_KEY = "YOUR_PERSPECTIVE_API_KEY";
const TOXICITY_THRESHOLD = 0.75; // 0 = not toxic, 1 = very toxic. Adjust as needed.

async function checkToxicityAI(text) {
  // If no key has been set up yet, skip this layer gracefully
  if (!PERSPECTIVE_API_KEY || PERSPECTIVE_API_KEY === "YOUR_PERSPECTIVE_API_KEY") {
    console.warn("Perspective API key not set — skipping AI toxicity check.");
    return { toxic: false, score: 0 };
  }

  try {
    const response = await fetch(
      `https://commentanalyzer.googleapis.com/v1alpha1/comments:analyze?key=${PERSPECTIVE_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          comment: { text: text },
          languages: ["en"],
          requestedAttributes: { TOXICITY: {} }
        })
      }
    );

    const data = await response.json();
    const score = data?.attributeScores?.TOXICITY?.summaryScore?.value ?? 0;

    return { toxic: score >= TOXICITY_THRESHOLD, score: score };
  } catch (err) {
    console.error("Perspective API error:", err);
    // If the AI check fails (e.g. network issue), don't block the student — fail open
    return { toxic: false, score: 0 };
  }
}

// --- Combined check used before allowing a doubt to be posted ---
// Returns { blocked: boolean, reason: string }
async function moderateText(text) {
  if (containsBadWords(text)) {
    return { blocked: true, reason: "Your message contains language that isn't allowed. Please rephrase your doubt respectfully." };
  }

  const aiResult = await checkToxicityAI(text);
  if (aiResult.toxic) {
    return { blocked: true, reason: "Our AI detected this message may be inappropriate. Please rephrase your doubt respectfully." };
  }

  return { blocked: false, reason: "" };
}
