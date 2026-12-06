export interface LocalRedactionSummary {
    sanitizedText: string;
    redactedCount: number;
    categoriesDetected: string[];
}
export declare function redactPromptLocally(text: string): LocalRedactionSummary;
export declare function checkUrlSsrfSafety(rawUrl: string): {
    safe: boolean;
    normalizedUrl?: string;
    reason?: string;
};
