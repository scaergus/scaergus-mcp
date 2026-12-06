# Security Policy

## Supported Versions

- `1.0.x` · Actively supported security updates

## Reporting a Vulnerability

Report security issues privately via GitHub Security Advisories:

- **Advisory Portal:** [https://github.com/scaergus/scaergus-mcp/security/advisories/new](https://github.com/scaergus/scaergus-mcp/security/advisories/new)
- **Canonical Security Manifest:** [https://scaergus.xyz/.well-known/security.txt](https://scaergus.xyz/.well-known/security.txt)

`scaergus-mcp` executes in strict read-only mode: local Shield redaction never logs or transmits raw secrets, and outbound catalog requests target `https://scaergus.xyz` over HTTPS only.
