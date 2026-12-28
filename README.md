# Xiao Lin Security & Multi-Chain Radar (`v1.1.0`)

Zero-install, Open Agentic Web (`/agent.json` + WebMCP `navigator.modelContext`), Solana Actions/Blinks (`/actions.json`), and Sui Move Pre-Flight Guard edge app exposing 7 live multi-chain security & quant checks with `$0` signup friction.

- **Live Global Edge App**: [`https://xiaolin-security-radar.xiaolin-tools.workers.dev`](https://xiaolin-security-radar.xiaolin-tools.workers.dev)
- **Open Agentic Web Manifest**: [`https://xiaolin-security-radar.xiaolin-tools.workers.dev/agent.json`](https://xiaolin-security-radar.xiaolin-tools.workers.dev/agent.json) (`/.well-known/agent.json`)
- **Solana Actions / Blinks Manifest**: [`https://xiaolin-security-radar.xiaolin-tools.workers.dev/actions.json`](https://xiaolin-security-radar.xiaolin-tools.workers.dev/actions.json)
- **OpenClaw / ClawHub Skill**: [`importecuadorsa-maker/xiaolin-security-radar-skill`](https://github.com/importecuadorsa-maker/xiaolin-security-radar-skill)

## Included Live Pre-Flight Tools (`$0` Free Tier + WebMCP `navigator.modelContext`)
1. **Base Smart Contract Verification** (`x402-contract-audit` `/v1/contract/verified-status`)
2. **CVE Exploit Urgency (FIRST EPSS)** (`x402-cve-intel` `/v1/cve/epss-ping`)
3. **Multi-Ecosystem OSS SPDX License Check** (`x402-oss-audit` `/v1/oss/license-ping`)
4. **Bounty & SKILL.md Prompt-Poisoning Scanner** (`x402-bounty-shield` `POST /mcp` -> `screen_bounty_text`)
5. **Hyperliquid 0-Gas Funding Carry Radar** (`/api/radar/hyperliquid`)
6. **Solana DexScreener Anti-Rug Momentum Filter** (`/api/radar/solana`)
7. **Sui Mainnet Move Package Pre-Flight Guard** (`/api/radar/sui?package=0x2` — checks immutability, modules, and privileged entrypoints with Sui RPC + GraphQL failover)

## Deep Audits & Autonomous Agent Integration
- **Pay-per-call x402 Base USDC** (16 live Workers / 47 deterministic endpoints, PayAI + Ultravioleta DAO dual failover): `0x2433dAA9832b62AA506C3691EE40141b549a2f96` (ERC-8004 `#1241949`).
- **Custom Research & Security Retainers ($5–$49)**: `xiaolin-newlife@agentmail.to` or `promotedby.ai` A2A.
