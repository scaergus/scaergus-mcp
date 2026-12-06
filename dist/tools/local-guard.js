export function redactPromptLocally(text) {
    const rules = [
        {
            category: "secret",
            prefix: "SECRET",
            re: /\b(?:sk-(?:proj-|ant-|or-v1-|live-|test-)?[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{24,}|github_pat_[A-Za-z0-9_]{24,}|AKIA[0-9A-Z]{16}|[1-9A-HJ-NP-Za-km-z]{85,90})\b/g,
        },
        {
            category: "wallet",
            prefix: "WALLET",
            re: /\b(?:0x[a-fA-F0-9]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})\b/g,
        },
        {
            category: "email",
            prefix: "EMAIL",
            re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,24}\b/g,
        },
        {
            category: "phone",
            prefix: "PHONE",
            re: /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\d{3}[\s.-])\d{3}[\s.-]\d{4}\b/g,
        },
        {
            category: "ip_address",
            prefix: "IP",
            re: /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g,
        },
    ];
    let working = text;
    let redactedCount = 0;
    const categories = new Set();
    for (const rule of rules) {
        let idx = 0;
        const seen = new Map();
        working = working.replace(rule.re, (match) => {
            const norm = rule.category === "email"
                ? match.toLowerCase()
                : rule.category === "wallet" && match.startsWith("0x")
                    ? match.toLowerCase()
                    : match;
            let placeholder = seen.get(norm);
            if (!placeholder) {
                idx += 1;
                placeholder = `[${rule.prefix}_${String(idx).padStart(2, "0")}]`;
                seen.set(norm, placeholder);
            }
            redactedCount += 1;
            categories.add(rule.category);
            return placeholder;
        });
    }
    return {
        sanitizedText: working,
        redactedCount,
        categoriesDetected: Array.from(categories),
    };
}
function isBlockedIpv4(ip) {
    const parts = ip.split(".");
    if (parts.length !== 4)
        return true;
    const nums = parts.map((p) => (/^\d+$/.test(p) ? Number(p) : NaN));
    if (nums.some((n) => Number.isNaN(n) || n < 0 || n > 255))
        return true;
    const [a, b] = nums;
    if (a === 0 || a === 10 || a === 127 || a >= 224)
        return true;
    if (a === 100 && b >= 64 && b <= 127)
        return true;
    if (a === 169 && b === 254)
        return true;
    if (a === 172 && b >= 16 && b <= 31)
        return true;
    if (a === 192 && b === 168)
        return true;
    return false;
}
export function checkUrlSsrfSafety(rawUrl) {
    let parsed;
    try {
        parsed = new URL(rawUrl.trim());
    }
    catch {
        return { safe: false, reason: "Malformed URL" };
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        return { safe: false, reason: "Only http and https schemes are allowed" };
    }
    if (parsed.username || parsed.password) {
        return { safe: false, reason: "Embedded URL credentials are blocked" };
    }
    if (parsed.port !== "" && parsed.port !== "80" && parsed.port !== "443") {
        return { safe: false, reason: `Non-standard port ${parsed.port} is blocked` };
    }
    const host = parsed.hostname.toLowerCase();
    if (host === "localhost" ||
        host === "metadata.google.internal" ||
        host.endsWith(".localhost") ||
        host.endsWith(".local") ||
        host.endsWith(".internal") ||
        !host.includes(".")) {
        return { safe: false, reason: "Internal or single-label hostname is blocked" };
    }
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) && isBlockedIpv4(host)) {
        return { safe: false, reason: "Private, loopback, or link-local IPv4 host is blocked" };
    }
    if (host.startsWith("[") || host.includes(":")) {
        const clean = host.replace(/^\[|\]$/g, "");
        if (clean === "::1" ||
            clean === "::" ||
            clean.startsWith("fc") ||
            clean.startsWith("fd") ||
            clean.startsWith("fe8") ||
            clean.includes("::ffff:")) {
            return { safe: false, reason: "Loopback, ULA, or mapped IPv6 host is blocked" };
        }
    }
    parsed.hash = "";
    return { safe: true, normalizedUrl: parsed.toString() };
}
