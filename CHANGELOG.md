# Changelog

All notable changes to `scaergus-mcp` are documented here and published via GitHub Releases and `/feed.xml`.

## [v1.0.0](https://github.com/scaergus/scaergus-mcp/releases/tag/v1.0.0) · 2026-12-04

### Added

- **MCP JSON-RPC 2.0 Server (`src/protocol/jsonrpc.ts`, `src/server.ts`, `src/cli.ts`):** Standards-compliant Model Context Protocol (`2024-11-05`) read-only server over `stdio` supporting `initialize`, `ping`, `tools/list`, and `tools/call`.
- **Local Privacy & SSRF Tools (`src/tools/local-guard.ts`):** `scaergus_redact_prompt` for local deterministic masking of API secrets, emails, Solana Base58 wallets, phones, and IPv4 hosts without external API calls, plus `scaergus_check_url_ssrf` for private/loopback/metadata URL screening.
- **Verified Catalog & Solana SPL Tools (`src/tools/scaergus-api.ts`):** `scaergus_search_catalog`, `scaergus_get_agent`, and `scaergus_inspect_solana_tier` connecting MCP hosts to live catalog endpoints and Solana Mainnet (`mainnet-beta`, Chain ID `101`) SPL tier boundaries.
