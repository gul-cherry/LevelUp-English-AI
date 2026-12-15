
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(503).json({
      error: "The AI service is not configured. Add GEMINI_API_KEY in Vercel."
    });
  }

  const { text, level } = req.body || {};
  const allowedLevels = ["A1", "A2", "B1", "B2", "C1", "C2"];

  if (
    typeof text !== "string" ||
    text.trim().length < 40 ||
    text.length > 12000
  ) {
    return res.status(400).json({
      error: "Please provide a text between 40 and 12,000 characters."
    });
  }

  if (!allowedLevels.includes(level)) {
    return res.status(400).json({
      error: "Please choose a valid CEFR level."
    });
  }

  const schema = {
    type: "object",
    properties: {
      title: { type: "string" },
      adapted_text: { type: "string" },
      vocabulary: {
        type: "array",
        items: {
          type: "object",
          properties: {
            word: { type: "string" },
            definition: { type: "string" },
            example: { type: "string" }
          },
          required: ["word", "definition", "example"]
        }
      },
      questions: {
        type: "array",
        items: {
          type: "object",
          properties: {
            question: { type: "string" },
            options: {
              type: "array",
              items: { type: "string" }
            },
            correct_index: { type: "integer" }
          },
          required: ["question", "options", "correct_index"]
        }
      }
    },
    required: ["title", "adapted_text", "vocabulary", "questions"]
  };

  const prompt = `You are an expert English-language teaching assistant.

Adapt the supplied source text for CEFR ${level}.

Follow these rules:
- Preserve the original meaning, key facts, names and important information.
- Do not invent facts.
- Adjust vocabulary, sentence length, grammar and complexity to a realistic ${level} learner.
- Do not merely shorten the text.
- Use English only.
- Create exactly 5 useful vocabulary items with simple definitions and short example sentences.
- Create exactly 5 reading-comprehension multiple-choice questions.
- Each question must have exactly 4 options and one correct answer.
- correct_index must be a number from 0 to 3.

Source text:
"""${text.trim()}"""`;

  try {
    const upstream = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          model: "gemini-3.5-flash-lite",
          input: prompt,
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema
          },
          generation_config: {
            temperature: 0.3
          }
        })
      }
    );

    const result = await upstream.json();

    if (!upstream.ok) {
      return res.status(502).json({
        error: result?.error?.message || "The AI provider returned an error."
      });
    }

    const output = result?.output_text;

    if (!output) {
      return res.status(502).json({
        error: "The AI returned an empty response. Please try again."
      });
    }

    const parsed = JSON.parse(output);

    if (
      !parsed.adapted_text ||
      !Array.isArray(parsed.vocabulary) ||
      !Array.isArray(parsed.questions)
    ) {
      return res.status(502).json({
        error: "The AI response was incomplete. Please try again."
      });
    }

    return res.status(200).json(parsed);

  } catch (error) {
    console.error("Adaptation error:", error);

    return res.status(500).json({
      error: "Could not process the text. Please try again."
    });
  }
}
