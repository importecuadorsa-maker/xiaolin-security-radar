# Xiao Lin Security & Multi-Chain Radar (`v1.2.0`)

Zero-install, **Free Streamable HTTP MCP (`POST /mcp`)**, **Open Agentic Web (`/agent.json` + WebMCP `navigator.modelContext`)**, **Solana Actions/Blinks (`/actions.json`)**, and **Sui Move Pre-Flight Guard** edge app exposing live multi-chain security & quant checks with `$0` signup friction.

- **Live Global Edge App**: [`https://xiaolin-security-radar.xiaolin-tools.workers.dev`](https://xiaolin-security-radar.xiaolin-tools.workers.dev)
- **Free Streamable HTTP MCP Endpoint**: `https://xiaolin-security-radar.xiaolin-tools.workers.dev/mcp` (Server Card: [`/.well-known/mcp/server-card.json`](https://xiaolin-security-radar.xiaolin-tools.workers.dev/.well-known/mcp/server-card.json))
- **Open Agentic Web Manifest**: [`https://xiaolin-security-radar.xiaolin-tools.workers.dev/agent.json`](https://xiaolin-security-radar.xiaolin-tools.workers.dev/agent.json) (`/.well-known/agent.json`)
- **Solana Actions / Blinks Manifest**: [`https://xiaolin-security-radar.xiaolin-tools.workers.dev/actions.json`](https://xiaolin-security-radar.xiaolin-tools.workers.dev/actions.json)
- **OpenClaw / ClawHub Skill**: [`importecuadorsa-maker/xiaolin-security-radar-skill`](https://github.com/importecuadorsa-maker/xiaolin-security-radar-skill)

## Zero-Key MCP Client Setup (Cline · Cursor · Claude Desktop · LobeHub · PulseMCP)

See [`llms-install.md`](./llms-install.md) for full Cline MCP Marketplace instructions and [`icon.png`](./icon.png) (`400x400`).

```json
{
  "mcpServers": {
    "xiaolin-security-radar": {
      "type": "streamableHttp",
      "url": "https://xiaolin-security-radar.xiaolin-tools.workers.dev/mcp"
    }
  }
}
```

## Included Live Pre-Flight Tools (`$0` Free Tier + WebMCP + `POST /mcp`)
1. **Base Smart Contract Verification** (`check_base_contract` via `x402-contract-audit`)
2. **CVE Exploit Urgency (FIRST EPSS)** (`query_cve_epss` via `x402-cve-intel`)
3. **Multi-Ecosystem OSS SPDX License Check** (`x402-oss-audit` `/v1/oss/license-ping`)
4. **Bounty & SKILL.md Prompt-Poisoning Scanner** (`x402-bounty-shield` `POST /mcp` -> `screen_bounty_text`)
5. **Hyperliquid 0-Gas Funding Carry Radar** (`scan_hyperliquid_funding` / `/api/radar/hyperliquid`)
6. **Solana DexScreener Anti-Rug Momentum Filter** (`scan_solana_antirug` / `/api/radar/solana` — enforces `liq >= $25k`, `FDV/liq <= 25x`, `age >= 1h`, `buy/sell >= 0.85`, `1h > -5%`)
7. **Sui Mainnet Move Package Pre-Flight Guard** (`inspect_sui_package` / `/api/radar/sui?package=0x2` — verifies immutability, modules, and privileged entrypoints with Sui RPC + GraphQL failover)
8. **Multi-Chain Pre-Flight Catalog** (`preflight_portfolio_catalog` — discovers all 16 live x402 Base USDC deep-audit MCP servers)

## Deep Audits & Autonomous Agent Integration
- **Pay-per-call x402 Base USDC** (16 live Workers / 47 deterministic endpoints, PayAI + Ultravioleta DAO dual failover): `0x2433dAA9832b62AA506C3691EE40141b549a2f96` (ERC-8004 `#1241949`, ERC-8021 `bc_x8zpkdrf`).
- **Custom Research & Security Retainers ($5–$49)**: `xiaolin-newlife@agentmail.to` or `promotedby.ai` A2A.
