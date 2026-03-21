# Vernacular Fact-Checker MVP

A minimal AI-powered fact-checking MVP for vernacular news claims.  
Users submit a claim in local language, the app translates/normalizes it, gathers web evidence, and returns a simple verdict with source links.

## Features

- Single-page UI for quick claim checking
- Language selection with translation fallback
- Evidence retrieval from web search results
- AI verdict labels:
  - `Likely True`
  - `Likely False`
  - `Unclear`
- Confidence score + short reason + cited links
- Basic safety guardrails:
  - low evidence => `Unclear`
  - low confidence => `Unclear`

## Tech Stack

- Next.js (App Router) + TypeScript
- Gemini API for translation and reasoning
- Lightweight server-side parsing for evidence links
- JSONL logs for request/result traceability

## Project Structure

- `app/page.tsx` - UI page
- `app/api/fact-check/route.ts` - main fact-check API
- `lib/ai.ts` - Gemini integration
- `lib/search.ts` - evidence search helper
- `lib/translate.ts` - translation wrapper
- `lib/schema.ts` - shared types

## Environment Variables

Create `.env.local`:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-1.5-flash
```

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`

## API

### `POST /api/fact-check`

Request body:

```json
{
  "claim": "Delhi is the capital of India",
  "language": "en"
}
```

Response shape:

```json
{
  "inputClaim": "string",
  "normalizedClaimEnglish": "string",
  "outputLanguage": "string",
  "verdict": "Likely True | Likely False | Unclear",
  "confidence": 0.0,
  "shortReason": "string",
  "translatedSummary": "string",
  "sources": [
    { "title": "string", "url": "string", "snippet": "string" }
  ]
}
```

## Notes

- This is an MVP focused on speed and demo readiness.
- It is not a final production-grade fact-checking system.
