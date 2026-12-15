export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "The AI service is not configured yet. Add GEMINI_API_KEY in your deployment environment." });
  }

  const { text, level } = req.body || {};
  const allowedLevels = ["A1", "A2", "B1", "B2", "C1", "C2"];
  if (typeof text !== "string" || text.trim().length < 40 || text.length > 12000) {
    return res.status(400).json({ error: "Please provide a text between 40 and 12,000 characters." });
  }
  if (!allowedLevels.includes(level)) {
    return res.status(400).json({ error: "Please choose a valid CEFR level." });
  }

  const prompt = `You are an expert English-language teaching assistant. Adapt the supplied source text for CEFR ${level}.
Follow these rules:
- Preserve the original meaning, key facts, names, and important information. Do not invent facts.
- Adjust vocabulary, sentence length, grammar, cohesion, and complexity to a realistic ${level} learner.
- Do not merely shorten the text. Make it appropriate for the selected CEFR level.
- Use English only.
- Create 5 useful vocabulary items with simple definitions and short example sentences.
- Create 5 reading-comprehension multiple-choice questions, each with 4 options and one correct answer.
- Return ONLY valid JSON with this exact structure:
{
  "title": "short suitable title",
  "adapted_text": "the complete adapted text with paragraph breaks",
  "vocabulary": [{"word":"...","definition":"...","example":"..."}],
  "questions": [{"question":"...","options":["...","...","...","..."],"correct_index":0}]
}
Source text:
"""${text.trim()}"""`;

  try {
    const upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(apiKey), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.3 }
      })
    });
    const result = await upstream.json();
    if (!upstream.ok) {
      return res.status(502).json({ error: result?.error?.message || "The AI provider returned an error." });
    }
    const output = result?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("");
    if (!output) return res.status(502).json({ error: "The AI returned an empty response. Please try again." });
    const parsed = JSON.parse(output);
    if (!parsed.adapted_text || !Array.isArray(parsed.vocabulary) || !Array.isArray(parsed.questions)) {
      return res.status(502).json({ error: "The AI response was incomplete. Please try again." });
    }
    return res.status(200).json(parsed);
  } catch (error) {
    return res.status(500).json({ error: "Could not process the text. Please try again." });
  }
}
