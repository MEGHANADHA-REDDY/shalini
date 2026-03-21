import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { generateVerdict } from "@/lib/ai";
import { searchEvidence } from "@/lib/search";
import { FactCheckResponse } from "@/lib/schema";
import { localizeSummary, normalizeClaimToEnglish } from "@/lib/translate";

type InputBody = {
  claim?: string;
  language?: string;
};

async function appendLog(payload: unknown): Promise<void> {
  const logPath = path.join(process.cwd(), "logs", "fact-check-log.jsonl");
  await fs.mkdir(path.dirname(logPath), { recursive: true });
  await fs.appendFile(logPath, `${JSON.stringify(payload)}\n`, "utf8");
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as InputBody;
    const claim = String(body.claim ?? "").trim();
    const language = String(body.language ?? "auto");

    if (!claim) {
      return NextResponse.json(
        { error: "Claim is required." },
        { status: 400 },
      );
    }

    const normalizedClaimEnglish = await normalizeClaimToEnglish(claim);
    const sources = await searchEvidence(`${normalizedClaimEnglish} fact check`);

    if (sources.length < 2) {
      const fallbackSummary =
        "Evidence is too limited to decide safely. Please verify with more trusted sources.";
      const translatedSummary = await localizeSummary(fallbackSummary, language);
      const fallback: FactCheckResponse = {
        inputClaim: claim,
        normalizedClaimEnglish,
        outputLanguage: language,
        verdict: "Unclear",
        confidence: 0.2,
        shortReason: fallbackSummary,
        translatedSummary,
        sources,
      };
      await appendLog({ timestamp: new Date().toISOString(), fallback });
      return NextResponse.json(fallback);
    }

    let verdictResult = await generateVerdict(normalizedClaimEnglish, sources);

    if (verdictResult.confidence < 0.45) {
      verdictResult = {
        ...verdictResult,
        verdict: "Unclear",
        shortReason: "Evidence is mixed or weak, so a safe verdict is unclear.",
      };
    }

    const summaryEnglish = `${verdictResult.verdict}. ${verdictResult.shortReason}`;
    const translatedSummary = await localizeSummary(summaryEnglish, language);

    const result: FactCheckResponse = {
      inputClaim: claim,
      normalizedClaimEnglish,
      outputLanguage: language,
      verdict: verdictResult.verdict,
      confidence: verdictResult.confidence,
      shortReason: verdictResult.shortReason,
      translatedSummary,
      sources: sources.slice(0, 5),
    };

    await appendLog({
      timestamp: new Date().toISOString(),
      claim,
      result,
    });

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Fact-check request failed unexpectedly.",
      },
      { status: 500 },
    );
  }
}
