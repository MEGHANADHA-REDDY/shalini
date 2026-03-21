import { clampConfidence, SourceItem, VerdictLabel } from "@/lib/schema";

const GEMINI_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/models";

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }
  return key;
}

function getModel(): string {
  return process.env.GEMINI_MODEL ?? "gemini-1.5-flash";
}

async function parseApiError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as {
      error?: { message?: string };
    };
    return data.error?.message || `Request failed with status ${response.status}.`;
  } catch {
    return `Request failed with status ${response.status}.`;
  }
}

type GeminiResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
};

function extractText(data: GeminiResponse): string {
  return (
    data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("")
      .trim() || ""
  );
}

async function callGemini(prompt: string, temperature = 0): Promise<string> {
  const apiKey = getApiKey();
  const model = getModel();
  const url = `${GEMINI_BASE_URL}/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature,
      },
    }),
  });

  if (!response.ok) {
    const message = await parseApiError(response);
    throw new Error(message);
  }

  const data = (await response.json()) as GeminiResponse;
  return extractText(data);
}

function extractJsonBlock(raw: string): string {
  const fenced = raw.match(/```json\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const first = raw.indexOf("{");
  const last = raw.lastIndexOf("}");
  if (first !== -1 && last !== -1 && last > first) {
    return raw.slice(first, last + 1);
  }
  return "{}";
}

export async function translateToEnglish(text: string): Promise<string> {
  try {
    const translated = await callGemini(
      [
        "Translate the input into plain factual English.",
        "Return only translated text and no extra commentary.",
        `Input: ${text}`,
      ].join("\n"),
      0,
    );
    return translated || text;
  } catch {
    return text;
  }
}

type LlmVerdict = {
  verdict: VerdictLabel;
  confidence: number;
  shortReason: string;
};

export async function generateVerdict(
  claimEnglish: string,
  sources: SourceItem[],
): Promise<LlmVerdict> {
  const evidenceBlock = sources
    .map(
      (s, index) =>
        `${index + 1}. ${s.title}\nURL: ${s.url}\nSnippet: ${s.snippet || "N/A"}`,
    )
    .join("\n\n");

  const raw = await callGemini(
    [
      "You are a careful fact-checking assistant.",
      "Use only supplied evidence and avoid certainty with weak evidence.",
      "Return ONLY valid JSON with keys: verdict, confidence, shortReason.",
      'Allowed verdict values: "Likely True", "Likely False", "Unclear".',
      "confidence must be a number from 0 to 1.",
      "",
      `Claim: ${claimEnglish}`,
      "",
      `Evidence:\n${evidenceBlock}`,
    ].join("\n"),
    0.2,
  );

  const parsed = JSON.parse(extractJsonBlock(raw)) as Partial<LlmVerdict>;
  const verdict = parsed.verdict;
  const allowed: VerdictLabel[] = ["Likely True", "Likely False", "Unclear"];

  return {
    verdict: allowed.includes(verdict as VerdictLabel)
      ? (verdict as VerdictLabel)
      : "Unclear",
    confidence: clampConfidence(Number(parsed.confidence ?? 0)),
    shortReason: String(parsed.shortReason ?? "Insufficient confidence."),
  };
}

export async function translateFromEnglish(
  text: string,
  targetLanguage: string,
): Promise<string> {
  if (!targetLanguage || targetLanguage === "auto" || targetLanguage === "en") {
    return text;
  }

  try {
    const translated = await callGemini(
      [
        `Translate the English text to language code: ${targetLanguage}.`,
        "Return only translated text and no extra commentary.",
        `Text: ${text}`,
      ].join("\n"),
      0,
    );
    return translated || text;
  } catch {
    return text;
  }
}
