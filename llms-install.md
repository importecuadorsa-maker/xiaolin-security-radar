# Cline MCP Marketplace Installation: Xiao Lin Security & Multi-Chain Radar

Install the zero-key **Xiao Lin Security & Multi-Chain Radar** Streamable HTTP MCP server (`POST /mcp`) directly in Cline, Cursor, Claude Code, LobeHub, or PulseMCP with `$0` signup friction.

## `cline_mcp_settings.json`

Add the following entry to your MCP settings (`"type": "streamableHttp"`):

```json
{
  "mcpServers": {
    "xiaolin-security-radar": {
      "type": "streamableHttp",
      "url": "https://xiaolin-security-radar.xiaolin-tools.workers.dev/mcp",
      "disabled": false,
      "autoApprove": [
        "check_base_contract",
        "query_cve_epss",
        "check_oss_license",
        "screen_bounty_text",
        "scan_hyperliquid_funding",
        "scan_solana_antirug",
        "inspect_sui_package"
      ]
    }
  }
}
```

## Included Free Pre-Flight Tools (`$0`)

1. `check_base_contract` — Base Mainnet contract verification & EIP-1967/1167 proxy status (`x402-contract-audit`)
2. `query_cve_epss` — FIRST EPSS 30-day exploit probability score (`x402-cve-intel`)
3. `check_oss_license` — Multi-ecosystem SPDX copyleft compliance gate (`x402-oss-audit`)
4. `screen_bounty_text` — GitHub bounty & SKILL.md prompt-poisoning detector (`x402-bounty-shield`)
5. `scan_hyperliquid_funding` — Hyperliquid 0-gas perp annualized funding carry radar
6. `scan_solana_antirug` — Solana DexScreener anti-rug momentum screen (`liq >= $25k`, `FDV/liq <= 25x`)
7. `inspect_sui_package` — Sui Mainnet Move package immutability & privileged entrypoint audit

## Machine-Readable Discovery & Full Paid x402 Portfolio

- **Icon (`400x400`)**: [`icon.png`](./icon.png)
- **MCP Server Card**: `https://xiaolin-security-radar.xiaolin-tools.workers.dev/.well-known/mcp/server-card.json`
- **AI Catalog (16 Base USDC MCPs + Radar)**: `https://xiaolin-security-radar.xiaolin-tools.workers.dev/.well-known/ai-catalog.json`
- **OpenClaw / ClawHub / x402 Full Catalog**: `https://xiaolin-security-radar.xiaolin-tools.workers.dev/llms-full.txt`
