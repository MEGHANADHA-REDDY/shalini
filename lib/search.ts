import { SourceItem } from "@/lib/schema";

function decodeHtml(value: string): string {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");
}

export async function searchEvidence(query: string): Promise<SourceItem[]> {
  const target = `https://duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
  const response = await fetch(target, {
    headers: {
      "User-Agent": "Mozilla/5.0",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to fetch evidence search results.");
  }

  const html = await response.text();
  const items: SourceItem[] = [];
  const pattern =
    /<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>[\s\S]*?<a[^>]*class="result__snippet"[^>]*>(.*?)<\/a>/g;

  for (const match of html.matchAll(pattern)) {
    const url = decodeHtml(match[1] ?? "");
    const title = decodeHtml((match[2] ?? "").replace(/<[^>]*>/g, "")).trim();
    const snippet = decodeHtml((match[3] ?? "").replace(/<[^>]*>/g, "")).trim();

    if (!url || !title) {
      continue;
    }

    items.push({ title, url, snippet });
    if (items.length >= 5) {
      break;
    }
  }

  return items;
}
