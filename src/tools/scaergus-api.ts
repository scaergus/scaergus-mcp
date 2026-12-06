export interface TierThreshold {
  tierKey: "PUBLIC" | "NODE" | "NEXUS" | "SOVEREIGN";
  minTokensWhole: number;
  dailyDiscoveries: number;
  dailyExecutions: number;
}

export const SOLANA_MAINNET_TIERS: ReadonlyArray<TierThreshold> = [
  { tierKey: "PUBLIC", minTokensWhole: 0, dailyDiscoveries: 5, dailyExecutions: 2 },
  { tierKey: "NODE", minTokensWhole: 300_000, dailyDiscoveries: 25, dailyExecutions: 10 },
  { tierKey: "NEXUS", minTokensWhole: 500_000, dailyDiscoveries: 75, dailyExecutions: 25 },
  { tierKey: "SOVEREIGN", minTokensWhole: 1_000_000, dailyDiscoveries: 200, dailyExecutions: 60 },
];

export function evaluateSolanaTier(wholeTokens: bigint): TierThreshold {
  let active = SOLANA_MAINNET_TIERS[0]!;
  for (const tier of SOLANA_MAINNET_TIERS) {
    if (wholeTokens >= BigInt(tier.minTokensWhole)) {
      active = tier;
    }
  }
  return active;
}

export async function fetchScaergusJson(
  baseUrl: string,
  pathname: string,
  fetchImpl: typeof fetch = fetch
): Promise<unknown> {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7500);
  try {
    const res = await fetchImpl(`${cleanBase}${pathname}`, {
      method: "GET",
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "User-Agent": "scaergus-mcp/1.0.0 (+https://scaergus.xyz)",
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${cleanBase}${pathname}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}
