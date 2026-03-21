export type VerdictLabel = "Likely True" | "Likely False" | "Unclear";

export type SourceItem = {
  title: string;
  url: string;
  snippet: string;
};

export type FactCheckResponse = {
  inputClaim: string;
  normalizedClaimEnglish: string;
  outputLanguage: string;
  verdict: VerdictLabel;
  confidence: number;
  shortReason: string;
  sources: SourceItem[];
  translatedSummary: string;
};

export function clampConfidence(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  if (value < 0) {
    return 0;
  }

  if (value > 1) {
    return 1;
  }

  return Number(value.toFixed(2));
}
