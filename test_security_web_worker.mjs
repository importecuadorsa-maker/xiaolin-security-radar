import assert from "node:assert/strict";
import { handleRequest } from "./worker.js";

async function runTests() {
  // 1. HTML micro-app root (WebMCP + 7 cards + 1-click 5-chain demo sweep) & health
  const rRoot = await handleRequest(new Request("https://radar.example/"));
  assert.equal(rRoot.status, 200);
  const html = await rRoot.text();
  assert.ok(html.includes("Xiao Lin Security &amp; Multi-Chain Radar"));
  assert.ok(html.includes("screen_bounty_text"));
  assert.ok(html.includes("/api/radar/hyperliquid"));
  assert.ok(html.includes("/api/radar/solana"));
  assert.ok(html.includes("/api/radar/sui"));
  assert.ok(html.includes("navigator.modelContext"));
  assert.ok(html.includes("btn-demo-sweep"));

  const rHealth = await handleRequest(new Request("https://radar.example/health"));
  assert.equal(rHealth.status, 200);
  const hJson = await rHealth.json();
  assert.equal(hJson.service, "xiaolin-security-radar");
  assert.equal(hJson.version, "1.2.3");
  assert.equal(hJson.erc8004_agent_id, 1241949);
  assert.equal(hJson.free_mcp_endpoint, "https://radar.example/mcp");
  assert.equal(hJson.llms_txt, "https://radar.example/llms.txt");
  assert.equal(hJson.pay_per_crawl.route, "/llms-full.txt");
  assert.equal(hJson.pay_per_crawl.amount_atomic, "1000");

  // 2. Open Agentic Web /agent.json & /.well-known/agent.json manifests
  for (const path of ["/agent.json", "/.well-known/agent.json"]) {
    const rAgent = await handleRequest(new Request(`https://radar.example${path}`));
    assert.equal(rAgent.status, 200);
    const ag = await rAgent.json();
    assert.equal(ag.protocol, "open-agentic-web");
    assert.equal(ag.version, "1.2.3");
    assert.equal(ag.webmcp.supported, true);
    assert.equal(ag.identity.erc8004_agent_id, 1241949);
    assert.equal(ag.interoperability.mcp_endpoint, "https://radar.example/mcp");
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

  // 5. Solana anti-rug radar rejects -10.5% falling knife (Engine B synced gates) while passing healthy pair
  const now = Date.now();
  const mockSolFetch = async (url) => {
    const u = String(url);
    if (u.includes("token-boosts/top/v1")) {
      return new Response(
        JSON.stringify([
          { chainId: "solana", tokenAddress: "SolGood111" },
          { chainId: "solana", tokenAddress: "SolKnife222" },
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
              baseToken: { symbol: "KNIFE", address: "SolKnife222" },
              priceUsd: "0.0005",
              liquidity: { usd: 80000 },
              fdv: 400000,
              volume: { h24: 180000 },
              txns: { h1: { buys: 12, sells: 16 } },
              priceChange: { h1: -10.52 },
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
  assert.equal(solJson.rejected[0].symbol, "KNIFE");
  assert.ok(solJson.rejected[0].reject_reasons.some((r) => r.startsWith("SEVERE_1H_DUMP:")));
  assert.ok(solJson.rejected[0].reject_reasons.some((r) => r.startsWith("HEAVY_SELL:")));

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

  // 7. SEP-2127 MCP Server Card & GET /mcp -> 405
  const rServerCard = await handleRequest(new Request("https://radar.example/.well-known/mcp/server-card.json"));
  assert.equal(rServerCard.status, 200);
  const scJson = await rServerCard.json();
  assert.equal(scJson.serverInfo.name, "xiaolin-security-radar");
  assert.equal(scJson.transport.endpoint, "https://radar.example/mcp");
  assert.equal(scJson.tools.length, 6);

  const rGetMcp = await handleRequest(new Request("https://radar.example/mcp", { method: "GET" }));
  assert.equal(rGetMcp.status, 405);

  // 8. POST /mcp initialize & tools/list
  const rInit = await handleRequest(
    new Request("https://radar.example/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
    })
  );
  assert.equal(rInit.status, 200);
  const initJson = await rInit.json();
  assert.equal(initJson.result.serverInfo.version, "1.2.3");

  const rList = await handleRequest(
    new Request("https://radar.example/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
    })
  );
  assert.equal(rList.status, 200);
  const listJson = await rList.json();
  assert.equal(listJson.result.tools.length, 6);
  assert.ok(listJson.result.tools.every((t) => t.annotations?.readOnlyHint === true));

  // 9. POST /mcp tools/call inspect_sui_package & preflight_portfolio_catalog
  const rCallSui = await handleRequest(
    new Request("https://radar.example/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: { name: "inspect_sui_package", arguments: { package_id: "0x2" } },
      }),
    }),
    {},
    mockSuiFetch
  );
  assert.equal(rCallSui.status, 200);
  const callSuiJson = await rCallSui.json();
  assert.equal(callSuiJson.result.isError, false);
  const parsedSui = JSON.parse(callSuiJson.result.content[0].text);
  assert.equal(parsedSui.risk_verdict, "REVIEW_PRIVILEGED_SURFACE");

  const rCallCat = await handleRequest(
    new Request("https://radar.example/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 4,
        method: "tools/call",
        params: { name: "preflight_portfolio_catalog", arguments: {} },
      }),
    })
  );
  assert.equal(rCallCat.status, 200);
  const catParsed = JSON.parse((await rCallCat.json()).result.content[0].text);
  assert.equal(catParsed.paid_x402_mcp_servers_count, 19);
  assert.equal(catParsed.erc8004_agent_id, 1241949);

  // 10. POST /mcp unknown tool returns JSON-RPC error cleanly
  const rBadTool = await handleRequest(
    new Request("https://radar.example/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 5,
        method: "tools/call",
        params: { name: "nonexistent_tool", arguments: {} },
      }),
    })
  );
  assert.equal(rBadTool.status, 400);

  // 11. ARD /.well-known/ai-catalog.json & /.well-known/mcp.json cover all 18 MCP services
  const rCatalog = await handleRequest(new Request("https://radar.example/.well-known/ai-catalog.json"));
  assert.equal(rCatalog.status, 200);
  assert.equal(rCatalog.headers.get("Access-Control-Allow-Origin"), "*");
  const catJson = await rCatalog.json();
  assert.equal(catJson.protocol, "agentic-resource-discovery");
  assert.equal(catJson.counts.total_resources, 20);
  assert.equal(catJson.counts.paid_x402_mcp_servers, 19);
  assert.equal(catJson.counts.paid_x402_endpoints, 58);
  assert.ok(catJson.resources.every((r) => r.media_type === "application/mcp-server-card+json" && r.server_card_url));

  const rMcpDir = await handleRequest(new Request("https://radar.example/.well-known/mcp.json"));
  assert.equal(rMcpDir.status, 200);
  const mcpDirJson = await rMcpDir.json();
  assert.equal(mcpDirJson.total_mcp_servers, 20);
  assert.equal(mcpDirJson.free_mcp.endpoint, "https://radar.example/mcp");
  assert.equal(mcpDirJson.paid_mcps.length, 19);
  assert.ok(mcpDirJson.paid_mcps.every((m) => m.network === "eip155:8453" && m.endpoint.endsWith("/mcp")));

  // 12. Scout #15 Free /robots.txt + /llms.txt vs x402 Pay-Per-Crawl /llms-full.txt ($0.001 Base USDC)
  const rRobots = await handleRequest(new Request("https://radar.example/robots.txt"));
  assert.equal(rRobots.status, 200);
  const robotsTxt = await rRobots.text();
  assert.ok(robotsTxt.includes("Allow: /.well-known/"));
  assert.ok(robotsTxt.includes("/llms-full.txt"));

  const rLlms = await handleRequest(new Request("https://radar.example/llms.txt"));
  assert.equal(rLlms.status, 200);
  const llmsTxt = await rLlms.text();
  assert.ok(llmsTxt.includes("x402-bounty-shield"));
  assert.ok(llmsTxt.includes("/llms-full.txt"));

  const rCrawl402 = await handleRequest(new Request("https://radar.example/llms-full.txt"));
  assert.equal(rCrawl402.status, 402);
  assert.ok(rCrawl402.headers.get("PAYMENT-REQUIRED"));
  const crawl402Body = await rCrawl402.json();
  assert.equal(crawl402Body.x402Version, 2);
  assert.equal(crawl402Body.accepts[0].network, "eip155:8453");
  assert.equal(crawl402Body.accepts[0].amount, "1000");

  // Unpaid request triggers dual-facilitator failover to Ultravioleta and returns full digest
  const settledCalls = [];
  const mockFacilitatorFetch = async (url, init) => {
    settledCalls.push(String(url));
    if (String(url).includes("facilitator.payai.network/verify")) {
      return new Response("free_tier_exhausted", { status: 429 });
    }
    if (String(url).includes("facilitator.ultravioletadao.xyz/verify")) {
      return new Response(JSON.stringify({ isValid: true }), { status: 200 });
    }
    if (String(url).includes("facilitator.ultravioletadao.xyz/settle")) {
      return new Response(JSON.stringify({ success: true, transaction: "0xabc123" }), { status: 200 });
    }
    throw new Error(`Unexpected facilitator call: ${url}`);
  };
  const fakeSig = Buffer.from(JSON.stringify({ x402Version: 2, payload: { mock: true } })).toString("base64");
  const rCrawlPaid = await handleRequest(
    new Request("https://radar.example/llms-full.txt", { headers: { "PAYMENT-SIGNATURE": fakeSig } }),
    {},
    mockFacilitatorFetch
  );
  assert.equal(rCrawlPaid.status, 200);
  assert.equal(rCrawlPaid.headers.get("X-Facilitator-Used"), "https://facilitator.ultravioletadao.xyz");
  assert.ok(rCrawlPaid.headers.get("PAYMENT-RESPONSE"));
  const fullTxt = await rCrawlPaid.text();
  assert.ok(fullTxt.includes("Full Agentic Digest (v1.2.3)"));
  assert.ok(fullTxt.includes("x402-oss-audit"));

  // 13. Linux Foundation A2A v1.0 Agent Card + a2a-x402/v0.1 extension
  const rA2aCard = await handleRequest(new Request("https://radar.example/.well-known/agent-card.json"));
  assert.equal(rA2aCard.status, 200);
  const a2aCard = await rA2aCard.json();
  assert.equal(a2aCard.protocolVersion, "1.0.0");
  assert.equal(a2aCard.skills.length, 6);
  const ext = a2aCard.capabilities.extensions.find((e) => e.uri === "https://github.com/google-agentic-commerce/a2a-x402/v0.1");
  assert.ok(ext);
  assert.equal(ext.params.payTo, "0x2433dAA9832b62AA506C3691EE40141b549a2f96");

  // 14. Scout #19 W3C WebMCP (document.modelContext + declarative forms) & VS Code/Cursor 1-click deeplinks
  assert.ok(html.includes("document.modelContext"));
  assert.ok(html.includes('toolname="check_base_contract"'));
  assert.ok(html.includes('toolname="inspect_sui_package"'));
  assert.ok(html.includes("cursor://anysphere.cursor-deeplink/mcp/install?name=xiaolin-security-radar"));
  assert.ok(html.includes("vscode:mcp/install?"));

  const rAgent2 = await handleRequest(new Request("https://radar.example/agent.json"));
  const ag2 = await rAgent2.json();
  assert.equal(ag2.webmcp.declarative_forms, true);
  assert.ok(ag2.webmcp.registration_apis.includes("document.modelContext.registerTool"));
  const dl = ag2.interoperability.ide_deeplinks;
  assert.ok(dl.cursor_deeplink.startsWith("cursor://anysphere.cursor-deeplink/mcp/install?name=xiaolin-security-radar&config="));
  const decodedCursor = JSON.parse(Buffer.from(decodeURIComponent(dl.cursor_deeplink.split("config=")[1]), "base64").toString("utf8"));
  assert.equal(decodedCursor.url, "https://radar.example/mcp");
  assert.ok(dl.vscode_deeplink.startsWith("vscode:mcp/install?"));
  const decodedVs = JSON.parse(decodeURIComponent(dl.vscode_deeplink.split("vscode:mcp/install?")[1]));
  assert.equal(decodedVs.url, "https://radar.example/mcp");
  assert.equal(decodedVs.type, "http");
  assert.ok(dl.vscode_cli.includes("code --add-mcp"));

  // 15. RFC 9727 /.well-known/api-catalog (linkset+json) & Wildcard /.well-known/agents.json multi-step flows
  const rApiCat = await handleRequest(new Request("https://radar.example/.well-known/api-catalog"));
  assert.equal(rApiCat.status, 200);
  assert.ok((rApiCat.headers.get("content-type") || "").includes("application/linkset+json"));
  const apiCatJson = await rApiCat.json();
  assert.equal(apiCatJson.linkset.length, 20);
  assert.ok(apiCatJson.linkset.some((entry) => entry.anchor === "https://x402-site-intel.xiaolin-tools.workers.dev/"));
  assert.ok(apiCatJson.linkset.some((entry) => entry.anchor === "https://x402-token-shield.xiaolin-tools.workers.dev/"));
  assert.ok(apiCatJson.linkset.some((entry) => entry.anchor === "https://x402-peg-bridge-guard.xiaolin-tools.workers.dev/"));

  const rAgentsFlows = await handleRequest(new Request("https://radar.example/.well-known/agents.json"));
  assert.equal(rAgentsFlows.status, 200);
  const agentsJson = await rAgentsFlows.json();
  assert.equal(agentsJson.schemaVersion, "0.1.0");
  assert.equal(agentsJson.flows.length, 4);
  const allFlowUrls = agentsJson.flows.flatMap((f) => f.steps.map((s) => s.url));
  assert.ok(allFlowUrls.includes("https://x402-llm-web.xiaolin-tools.workers.dev/v1/web/repo-llms-summary"));
  assert.ok(allFlowUrls.includes("https://x402-site-intel.xiaolin-tools.workers.dev/v1/web/aeo-quick-check"));
  assert.ok(allFlowUrls.includes("https://x402-peg-bridge-guard.xiaolin-tools.workers.dev/v1/bridge/corridor-health"));
  assert.ok(allFlowUrls.includes("https://x402-pkg-shield.xiaolin-tools.workers.dev/v1/pkg/npm-audit"));
  assert.ok(allFlowUrls.includes("https://x402-oss-audit.xiaolin-tools.workers.dev/v1/oss/dependency-audit"));
  assert.ok(allFlowUrls.includes("https://x402-contract-audit.xiaolin-tools.workers.dev/v1/contract/proxy-resolve"));
  assert.ok(
    agentsJson.flows.every(
      (flow) =>
        flow.payment.network === "eip155:8453" &&
        flow.steps.length >= 3 &&
        flow.steps.every((step) => step.url.startsWith("https://"))
    )
  );

  console.log("ALL 15 xiaolin-security-radar v1.2.3 RFC9727 + AGENTS.JSON + WEB + WEBMCP + IDE DEEPLINKS + MCP + ARD + A2A + PAY-PER-CRAWL TESTS PASSED");
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
