export type PriceSignal = {
  state: "below" | "above" | "unknown";
  amount: number | null;
  fingerprint: string;
};

const currencyMarkers: Record<string, string> = {
  USD: "(?:US\\$|\\$)",
  INR: "₹",
  EUR: "€",
  GBP: "£",
  CAD: "(?:CA\\$|C\\$)",
  AUD: "(?:AU\\$|A\\$)",
  JPY: "(?:JP¥|¥)",
};

export function extractCurrencyPrices(text: string, currency: string): number[] {
  const code = currency.toUpperCase();
  const marker = currencyMarkers[code];
  if (!marker) return [];

  const number = "(\\d{1,3}(?:,\\d{3})+(?:\\.\\d{1,2})?|\\d+(?:\\.\\d{1,2})?)";
  const pattern = new RegExp(`(?:\\b${code}\\b\\s*|${marker}\\s*)${number}`, "gi");
  const values: number[] = [];
  for (const match of text.matchAll(pattern)) {
    const raw = match[1];
    if (!raw) continue;
    const value = Number(raw.replaceAll(",", ""));
    if (Number.isFinite(value) && value > 0) values.push(value);
  }
  return values;
}

export function getPriceSignal(texts: string[], currency: string, target: number): PriceSignal {
  const mentions = texts.flatMap((text) => extractCurrencyPrices(text, currency));
  const amount = mentions.length ? Math.min(...mentions) : null;
  if (amount === null) return { state: "unknown", amount: null, fingerprint: "unknown" };
  if (amount <= target) return { state: "below", amount, fingerprint: "below-target" };
  return { state: "above", amount, fingerprint: "above-target" };
}

export async function fingerprintResults(
  results: { title: string; url: string; content: string }[],
): Promise<string> {
  const stable = results
    .slice(0, 6)
    .map((result) => `${result.url.trim()}\n${result.title.trim()}\n${result.content.trim().slice(0, 700)}`)
    .join("\n---\n");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(stable));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}