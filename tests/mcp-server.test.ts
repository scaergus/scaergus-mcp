import { describe, expect, it } from "vitest";
import {
  checkUrlSsrfSafety,
  evaluateSolanaTier,
  MCP_PROTOCOL_VERSION,
  redactPromptLocally,
  ScaergusMcpServer,
} from "../src/index.js";

describe("Scaergus MCP JSON-RPC 2.0 server and privacy tools", () => {
  it("handles initialize and tools/list over JSON-RPC 2.0", async () => {
    const server = new ScaergusMcpServer();
    const initRes = await server.handleRequest({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {},
    });
    expect(initRes?.result).toMatchObject({
      protocolVersion: MCP_PROTOCOL_VERSION,
      serverInfo: { name: "scaergus-mcp", version: "1.0.0" },
    });

    const listRes = await server.handleRequest({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/list",
    });
    const tools = (listRes?.result as { tools: Array<{ name: string }> }).tools;
    expect(tools.map((t) => t.name)).toContain("scaergus_redact_prompt");
    expect(tools.map((t) => t.name)).toContain("scaergus_inspect_solana_tier");
  });

  it("redacts secrets, Solana wallets, and emails locally via scaergus_redact_prompt", async () => {
    const res = redactPromptLocally(
      "Deploy with sk-proj-9A8b7C6d5E4f3G2h1I0jKlMn for dev@scaergus.xyz and 7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"
    );
    expect(res.sanitizedText).toBe("Deploy with [SECRET_01] for [EMAIL_01] and [WALLET_01]");
    expect(res.redactedCount).toBe(3);
  });

  it("enforces SSRF safety and evaluates Solana Mainnet (101) SPL tiers", async () => {
    expect(checkUrlSsrfSafety("https://scaergus.xyz/openapi.json").safe).toBe(true);
    expect(checkUrlSsrfSafety("http://169.254.169.254/latest/meta-data/").safe).toBe(false);
    expect(checkUrlSsrfSafety("http://127.0.0.1:3000/api").safe).toBe(false);

    expect(evaluateSolanaTier(299_999n).tierKey).toBe("PUBLIC");
    expect(evaluateSolanaTier(300_000n).tierKey).toBe("NODE");
    expect(evaluateSolanaTier(500_000n).tierKey).toBe("NEXUS");
    expect(evaluateSolanaTier(1_000_000n).tierKey).toBe("SOVEREIGN");
  });

  it("executes scaergus_search_catalog against injected fetch transport", async () => {
    const server = new ScaergusMcpServer({
      apiBaseUrl: "https://scaergus.xyz",
      fetchImpl: async () =>
        new Response(
          JSON.stringify({ total: 1, agents: [{ slug: "scaergus-warden", name: "Warden" }] }),
          { status: 200 }
        ),
    });

    const rpc = await server.handleRequest({
      jsonrpc: "2.0",
      id: 9,
      method: "tools/call",
      params: {
        name: "scaergus_search_catalog",
        arguments: { category: "Security" },
      },
    });

    const text = (rpc?.result as { content: Array<{ text: string }> }).content[0]?.text ?? "";
    expect(text).toContain('"scaergus-warden"');
  });
});
