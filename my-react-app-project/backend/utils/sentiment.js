const ML_URL = process.env.ML_URL || "http://localhost:8000";

const fromRating = (r) => (r >= 4 ? "positive" : r === 3 ? "neutral" : "negative");

// Returns { sentiment, confidence, source }
// source "ml"     = predicted by the trained model
// source "rating" = fallback (no comment written, or ML service is off)
export const analyze = async (text, rating) => {
  const clean = (text || "").trim();

  if (!clean) {
    return { sentiment: fromRating(rating), confidence: null, source: "rating" };
  }

  try {
    const res = await fetch(`${ML_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: clean }),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) throw new Error("ML service error");
    const data = await res.json();
    return { sentiment: data.sentiment, confidence: data.confidence, source: "ml" };
  } catch {
    // ML service is down: the review still saves
    return { sentiment: fromRating(rating), confidence: null, source: "rating" };
  }
};