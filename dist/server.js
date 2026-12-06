import { z } from "zod";
import { makeJsonRpcError, makeJsonRpcResult, } from "./protocol/jsonrpc.js";
import { checkUrlSsrfSafety, redactPromptLocally } from "./tools/local-guard.js";
import { evaluateSolanaTier, fetchScaergusJson, SOLANA_MAINNET_TIERS } from "./tools/scaergus-api.js";
export const MCP_PROTOCOL_VERSION = "2024-11-05";
export const SCAERGUS_MCP_TOOLS = [
    {
        name: "scaergus_redact_prompt",
        description: "Deterministically masks API keys, Solana wallets and keypairs, email addresses, phones, and IPv4 hosts locally in memory using Scaergus Shield placeholders.",
        inputSchema: {
            type: "object",
            properties: {
                text: { type: "string", description: "Raw prompt text to sanitize locally." },
            },
            required: ["text"],
        },
    },
    {
        name: "scaergus_check_url_ssrf",
        description: "Validates whether a candidate HTTP/HTTPS URL is safe for external agent retrieval (blocks localhost, RFC1918, CGNAT, and cloud metadata IPs).",
        inputSchema: {
            type: "object",
            properties: {
                url: { type: "string", description: "Candidate URL to validate." },
            },
            required: ["url"],
        },
    },
    {
        name: "scaergus_search_catalog",
        description: "Searches the verified Scaergus AI agent catalog with optional query, category, and productType filters.",
        inputSchema: {
            type: "object",
            properties: {
                q: { type: "string", description: "Search keyword across agent names and capabilities." },
                category: { type: "string", description: "Optional category filter (Security, Web3, Research, Development, Finance)." },
                productType: { type: "string", description: "Optional productType filter (first_party_agent, autonomous_agent, platform, tool)." },
            },
        },
    },
    {
        name: "scaergus_get_agent",
        description: "Fetches full provenance URLs (official site, pricing docs, privacy policy) and capabilities for a specific Scaergus catalog slug.",
        inputSchema: {
            type: "object",
            properties: {
                slug: { type: "string", description: "Catalog agent slug (for example: scaergus-warden, scaergus-spectre, scaergus-scout)." },
            },
            required: ["slug"],
        },
    },
    {
        name: "scaergus_inspect_solana_tier",
        description: "Evaluates software quota tiers on Solana Mainnet (mainnet-beta, Chain ID 101) for an optional whole-token balance and reads live platform access status.",
        inputSchema: {
            type: "object",
            properties: {
                wholeTokens: { type: "string", description: "Optional integer whole-token amount (for example '300000')." },
            },
        },
    },
];
export class ScaergusMcpServer {
    apiBaseUrl;
    fetchImpl;
    constructor(options) {
        this.apiBaseUrl = options?.apiBaseUrl ?? process.env.SCAERGUS_API_BASE_URL ?? "https://scaergus.xyz";
        this.fetchImpl = options?.fetchImpl ?? fetch;
    }
    async handleRequest(req) {
        if (req.id === undefined) {
            return null;
        }
        switch (req.method) {
            case "initialize":
                return makeJsonRpcResult(req.id, {
                    protocolVersion: MCP_PROTOCOL_VERSION,
                    capabilities: { tools: {} },
                    serverInfo: {
                        name: "scaergus-mcp",
                        version: "1.0.0",
                    },
                });
            case "ping":
                return makeJsonRpcResult(req.id, {});
            case "tools/list":
                return makeJsonRpcResult(req.id, { tools: SCAERGUS_MCP_TOOLS });
            case "tools/call": {
                const name = typeof req.params?.name === "string" ? req.params.name : "";
                const rawArgs = req.params?.arguments && typeof req.params.arguments === "object"
                    ? req.params.arguments
                    : {};
                if (!name) {
                    return makeJsonRpcError(req.id, -32602, "Missing tool name in tools/call");
                }
                const toolResult = await this.invokeTool(name, rawArgs);
                return makeJsonRpcResult(req.id, toolResult);
            }
            default:
                return makeJsonRpcError(req.id, -32601, `Method not found: ${req.method}`);
        }
    }
    async invokeTool(name, args) {
        try {
            if (name === "scaergus_redact_prompt") {
                const parsed = z.object({ text: z.string().max(50_000) }).parse(args);
                const summary = redactPromptLocally(parsed.text);
                return {
                    content: [{ type: "text", text: JSON.stringify(summary, null, 2) }],
                };
            }
            if (name === "scaergus_check_url_ssrf") {
                const parsed = z.object({ url: z.string().min(1).max(2048) }).parse(args);
                const check = checkUrlSsrfSafety(parsed.url);
                return {
                    content: [{ type: "text", text: JSON.stringify(check, null, 2) }],
                };
            }
            if (name === "scaergus_search_catalog") {
                const parsed = z
                    .object({
                    q: z.string().optional(),
                    category: z.string().optional(),
                    productType: z.string().optional(),
                })
                    .parse(args);
                const qs = new URLSearchParams();
                if (parsed.q)
                    qs.set("q", parsed.q);
                if (parsed.category)
                    qs.set("category", parsed.category);
                if (parsed.productType)
                    qs.set("productType", parsed.productType);
                const suffix = qs.toString() ? `?${qs.toString()}` : "";
                const data = await fetchScaergusJson(this.apiBaseUrl, `/api/agents${suffix}`, this.fetchImpl);
                return {
                    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
                };
            }
            if (name === "scaergus_get_agent") {
                const parsed = z
                    .object({ slug: z.string().regex(/^[a-z0-9-]+$/i) })
                    .parse(args);
                const data = await fetchScaergusJson(this.apiBaseUrl, `/api/agents/${encodeURIComponent(parsed.slug.toLowerCase())}`, this.fetchImpl);
                return {
                    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
                };
            }
            if (name === "scaergus_inspect_solana_tier") {
                const parsed = z.object({ wholeTokens: z.string().regex(/^\d+$/).optional() }).parse(args);
                const evaluated = parsed.wholeTokens
                    ? evaluateSolanaTier(BigInt(parsed.wholeTokens))
                    : SOLANA_MAINNET_TIERS[0];
                let liveAccess = null;
                try {
                    liveAccess = await fetchScaergusJson(this.apiBaseUrl, "/api/access", this.fetchImpl);
                }
                catch {
                    liveAccess = { note: "Offline tier calculation returned; live endpoint unreachable." };
                }
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify({
                                network: "Solana Mainnet",
                                cluster: "mainnet-beta",
                                chainId: 101,
                                evaluatedTier: evaluated,
                                allTiers: SOLANA_MAINNET_TIERS,
                                platformAccess: liveAccess,
                            }, null, 2),
                        },
                    ],
                };
            }
            return {
                isError: true,
                content: [{ type: "text", text: `Unknown tool: ${name}` }],
            };
        }
        catch (err) {
            return {
                isError: true,
                content: [
                    {
                        type: "text",
                        text: err instanceof Error ? err.message : "Tool execution failed",
                    },
                ],
            };
        }
    }
}
