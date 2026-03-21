import { translateFromEnglish, translateToEnglish } from "@/lib/ai";

export async function normalizeClaimToEnglish(claim: string): Promise<string> {
  return translateToEnglish(claim);
}

export async function localizeSummary(
  summaryEnglish: string,
  targetLanguage: string,
): Promise<string> {
  return translateFromEnglish(summaryEnglish, targetLanguage);
}
