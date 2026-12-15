# LevelUp English AI

A responsive English-learning web app that adapts source texts to CEFR levels A1–C2 and generates vocabulary and comprehension practice.

## Features
- English-only interface with a lavender visual theme
- Source text input (40–12,000 characters)
- CEFR target selection: A1, A2, B1, B2, C1, C2
- AI-generated adapted reading
- Vocabulary with definitions and examples
- Five multiple-choice comprehension questions
- Answer checking and copy adapted text

## AI provider
The backend uses the Gemini API (`gemini-2.5-flash`). The API key is kept on the server and is never included in browser JavaScript.

## Deploy online with Vercel
1. Create a free account at https://vercel.com/
2. Create a Gemini API key at https://aistudio.google.com/apikey
3. Upload this project to a GitHub repository.
4. In Vercel, choose **Add New → Project** and import the repository.
5. In Project Settings → Environment Variables, add:
   - Name: `GEMINI_API_KEY`
   - Value: your Gemini API key
6. Redeploy the project.
7. Open the Vercel deployment URL and test the adaptation tool.

Do not paste the API key into `app.js`, `index.html`, or any public file. Keep it only in Vercel Environment Variables.

## Run locally
Install Node.js and Vercel CLI, then run:
```bash
npm install -g vercel
vercel dev
```
Set `GEMINI_API_KEY` in your local environment before starting the development server.

## Academic testing
Before using generated materials in class or submitting the project:
- Compare the adapted version with the source and confirm the original meaning is preserved.
- Check vocabulary and grammar against reliable references.
- Have a human reviewer verify the CEFR suitability.
- Record prompts, test examples, errors, and limitations in the project report.

## Limitations
AI-generated CEFR adaptation is an approximation, not a certified CEFR assessment. Teacher review is required. Do not submit personal or confidential learner data.
