import assert from "node:assert/strict";
import { handleRequest } from "./worker.js";

async function runTests() {
  // 1. HTML micro-app root (WebMCP + 7 cards) & health
  const rRoot = await handleRequest(new Request("https://radar.example/"));
  assert.equal(rRoot.status, 200);
  const html = await rRoot.text();
  assert.ok(html.includes("Xiao Lin Security &amp; Multi-Chain Radar"));
  assert.ok(html.includes("screen_bounty_text"));
  assert.ok(html.includes("/api/radar/hyperliquid"));
  assert.ok(html.includes("/api/radar/solana"));
  assert.ok(html.includes("/api/radar/sui"));
  assert.ok(html.includes("navigator.modelContext"));

  const rHealth = await handleRequest(new Request("https://radar.example/health"));
  assert.equal(rHealth.status, 200);
  const hJson = await rHealth.json();
  assert.equal(hJson.service, "xiaolin-security-radar");
  assert.equal(hJson.version, "1.1.0");
  assert.equal(hJson.erc8004_agent_id, 1241949);

  // 2. Open Agentic Web /agent.json & /.well-known/agent.json manifests
  for (const path of ["/agent.json", "/.well-known/agent.json"]) {
    const rAgent = await handleRequest(new Request(`https://radar.example${path}`));
    assert.equal(rAgent.status, 200);
    const ag = await rAgent.json();
    assert.equal(ag.protocol, "open-agentic-web");
    assert.equal(ag.webmcp.supported, true);
    assert.equal(ag.identity.erc8004_agent_id, 1241949);
    assert.ok(ag.capabilities.some((c) => c.name === "inspect_sui_package"));
  }

  // 3. Public SVG logo & Solana Actions/Blinks manifest + CORS headers
  const rLogo = await handleRequest(new Request("https://radar.example/logo.svg"));
  assert.equal(rLogo.status, 200);
  assert.ok((rLogo.headers.get("content-type") || "").includes("image/svg+xml"));

  const rActions = await handleRequest(new Request("https://radar.example/actions.json"));
  assert.equal(rActions.status, 200);
  assert.equal(rActions.headers.get("X-Action-Version"), "2.1.3");
  assert.equal(rActions.headers.get("Access-Control-Allow-Origin"), "*");
  const aJson = await rActions.json();
  assert.ok(Array.isArray(aJson.rules) && aJson.rules.length >= 1);

  const rCard = await handleRequest(new Request("https://radar.example/api/actions/security-check"));
  assert.equal(rCard.status, 200);
  const cJson = await rCard.json();
  assert.equal(cJson.type, "action");
  assert.ok(cJson.icon.endsWith("/logo.svg"));

  // 4. Hyperliquid funding radar parser
  const mockHlFetch = async (url) => {
    assert.equal(String(url), "https://api.hyperliquid.xyz/info");
    return new Response(
      JSON.stringify([
        { universe: [{ name: "BTC" }, { name: "INIT" }, { name: "DEAD", isDelisted: true }] },
        [
          { funding: "0.00001", markPx: "95000", openInterest: "100", dayNtlVlm: "9000000" },
          { funding: "-0.0007", markPx: "0.42", openInterest: "2000000", dayNtlVlm: "5000000" },
          { funding: "0.01", markPx: "1", openInterest: "1000", dayNtlVlm: "500000" },
        ],
      ]),
      { status: 200 }
    );
  };
  const rHl = await handleRequest(new Request("https://radar.example/api/radar/hyperliquid?min_apr=25"), {}, mockHlFetch);
  assert.equal(rHl.status, 200);
  const hlJson = await rHl.json();
  assert.equal(hlJson.candidates_count, 1);
  assert.equal(hlJson.candidates[0].coin, "INIT");
  assert.equal(hlJson.candidates[0].direction, "LONG_PERP_SHORT_SPOT");

  // 5. Solana anti-rug radar filters severe -55% dump while passing healthy pair
  const now = Date.now();
  const mockSolFetch = async (url) => {
    const u = String(url);
    if (u.includes("token-boosts/top/v1")) {
      return new Response(
        JSON.stringify([
          { chainId: "solana", tokenAddress: "SolGood111" },
          { chainId: "solana", tokenAddress: "SolDump222" },
        ]),
        { status: 200 }
      );
    }
    if (u.includes("latest/dex/tokens/")) {
      return new Response(
        JSON.stringify({
          pairs: [
            {
              chainId: "solana",
              baseToken: { symbol: "GOOD", address: "SolGood111" },
              priceUsd: "0.0125",
              liquidity: { usd: 150000 },
              fdv: 900000,
              volume: { h24: 300000 },
              txns: { h1: { buys: 45, sells: 30 } },
              priceChange: { h1: 6.4 },
              pairCreatedAt: now - 10_000_000,
            },
            {
              chainId: "solana",
              baseToken: { symbol: "DUMP", address: "SolDump222" },
              priceUsd: "0.0005",
              liquidity: { usd: 80000 },
              fdv: 400000,
              volume: { h24: 180000 },
              txns: { h1: { buys: 5, sells: 35 } },
              priceChange: { h1: -55.0 },
              pairCreatedAt: now - 10_000_000,
            },
          ],
        }),
        { status: 200 }
      );
    }
    throw new Error(`Unexpected URL: ${u}`);
  };
  const rSol = await handleRequest(new Request("https://radar.example/api/radar/solana?limit=5"), {}, mockSolFetch);
  assert.equal(rSol.status, 200);
  const solJson = await rSol.json();
  assert.equal(solJson.tokens_checked, 2);
  assert.equal(solJson.passed_count, 1);
  assert.equal(solJson.passed[0].symbol, "GOOD");
  assert.equal(solJson.rejected[0].symbol, "DUMP");
  assert.ok(solJson.rejected[0].reject_reasons.some((r) => r.startsWith("SEVERE_1H_DUMP:")));

  // 6. Sui Move Package Pre-Flight Guard (RPC inspection + privileged function detection)
  const mockSuiFetch = async (url, init) => {
    const body = JSON.parse(init.body);
    if (body.method === "sui_getObject") {
      return new Response(
        JSON.stringify({
          result: { data: { objectId: "0x2", version: "42", digest: "SuiDigest123", owner: "Immutable" } },
        }),
        { status: 200 }
      );
    }
    if (body.method === "sui_getNormalizedMoveModulesByPackage") {
      return new Response(
        JSON.stringify({
          result: {
            coin: {
              exposedFunctions: {
                value: { isEntry: false },
                mint_and_transfer: { isEntry: true },
              },
            },
          },
        }),
        { status: 200 }
      );
    }
    throw new Error(`Unexpected Sui method: ${body.method}`);
  };
  const rSui = await handleRequest(new Request("https://radar.example/api/radar/sui?package=0x2"), {}, mockSuiFetch);
  assert.equal(rSui.status, 200);
  const suiJson = await rSui.json();
  assert.equal(suiJson.is_immutable, true);
  assert.equal(suiJson.modules_count, 1);
  assert.equal(suiJson.entry_functions_count, 1);
  assert.equal(suiJson.risk_verdict, "REVIEW_PRIVILEGED_SURFACE");
  assert.ok(suiJson.privileged_functions_sample.some((f) => f.includes("coin::mint_and_transfer")));

  const rBadSui = await handleRequest(new Request("https://radar.example/api/radar/sui?package=not-hex"), {}, mockSuiFetch);
  assert.equal(rBadSui.status, 400);

  console.log("ALL 6 xiaolin-security-radar WEB WORKER TESTS PASSED");
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
