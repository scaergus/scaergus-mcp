export interface TierThreshold {
    tierKey: "PUBLIC" | "NODE" | "NEXUS" | "SOVEREIGN";
    minTokensWhole: number;
    dailyDiscoveries: number;
    dailyExecutions: number;
}
export declare const SOLANA_MAINNET_TIERS: ReadonlyArray<TierThreshold>;
export declare function evaluateSolanaTier(wholeTokens: bigint): TierThreshold;
export declare function fetchScaergusJson(baseUrl: string, pathname: string, fetchImpl?: typeof fetch): Promise<unknown>;
