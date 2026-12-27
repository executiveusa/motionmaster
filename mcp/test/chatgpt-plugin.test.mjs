import test from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../dist/config.js";
import { startChatServer, TOOL_NAMES } from "../dist/index.js";
import { CHATGPT_TOOL_NAMES } from "../dist/tools.js";

async function mcpPost(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (res.headers.get("content-type")?.includes("text/event-stream")) {
    const dataLine = text
      .split("\n")
      .find((line) => line.startsWith("data: "));
    return { status: res.status, json: dataLine ? JSON.parse(dataLine.slice(6)) : null };
  }
  return { status: res.status, json: JSON.parse(text) };
}

test("ChatGPT plugin endpoints: challenge, OAuth metadata, curated /mcp/chatgpt tools, and MCP annotations", async () => {
  const prevToken = process.env.OPENAI_APPS_CHALLENGE_TOKEN;
  const prevPublic = process.env.MOTION_MASTER_PUBLIC_URL;
  process.env.OPENAI_APPS_CHALLENGE_TOKEN = "openai-challenge-test-token-2026";
  process.env.MOTION_MASTER_PUBLIC_URL = "https://mcp.example.test";

  const config = loadConfig({ host: "127.0.0.1", port: 0 });
  const running = await startChatServer(config);
  try {
    // 1. OpenAI domain verification challenge endpoint
    const chal = await fetch(`${running.url}/.well-known/openai-apps-challenge`);
    assert.equal(chal.status, 200);
    assert.match(chal.headers.get("content-type") ?? "", /text\/plain/i);
    assert.equal(await chal.text(), "openai-challenge-test-token-2026");

    // 2. RFC 9728 OAuth 2.1 protected resource metadata
    const oauthRes = await fetch(`${running.url}/.well-known/oauth-protected-resource`);
    assert.equal(oauthRes.status, 200);
    const oauth = await oauthRes.json();
    assert.equal(oauth.resource, "https://mcp.example.test/mcp/chatgpt");
    assert.ok(Array.isArray(oauth.authorization_servers) && oauth.authorization_servers.length >= 1);
    assert.deepEqual(oauth.bearer_methods_supported, ["header"]);

    // 3. Curated /mcp/chatgpt profile returns exact 12 read-only annotated tools
    const gptList = await mcpPost(`${running.url}/mcp/chatgpt`, {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
      params: {},
    });
    assert.equal(gptList.status, 200);
    const gptTools = gptList.json?.result?.tools ?? [];
    assert.equal(gptTools.length, CHATGPT_TOOL_NAMES.length);
    for (const tool of gptTools) {
      assert.ok(tool.annotations, `missing annotations on ChatGPT tool ${tool.name}`);
      assert.equal(tool.annotations.readOnlyHint, true, `${tool.name} should be readOnlyHint: true`);
      assert.equal(tool.annotations.destructiveHint, false, `${tool.name} should be destructiveHint: false`);
      assert.equal(tool.annotations.idempotentHint, true, `${tool.name} should be idempotentHint: true`);
      assert.equal(typeof tool.annotations.openWorldHint, "boolean");
    }

    // 4. Full /mcp endpoint returns all 52 tools, every one carrying annotations
    const fullList = await mcpPost(`${running.url}/mcp`, {
      jsonrpc: "2.0",
      id: 2,
      method: "tools/list",
      params: {},
    });
    assert.equal(fullList.status, 200);
    const fullTools = fullList.json?.result?.tools ?? [];
    assert.equal(fullTools.length, TOOL_NAMES.length);
    for (const tool of fullTools) {
      assert.ok(tool.annotations, `missing annotations on MCP tool ${tool.name}`);
      assert.equal(typeof tool.annotations.readOnlyHint, "boolean");
      assert.equal(typeof tool.annotations.destructiveHint, "boolean");
      assert.equal(typeof tool.annotations.idempotentHint, "boolean");
      assert.equal(typeof tool.annotations.openWorldHint, "boolean");
    }
  } finally {
    await running.close();
    if (prevToken === undefined) delete process.env.OPENAI_APPS_CHALLENGE_TOKEN;
    else process.env.OPENAI_APPS_CHALLENGE_TOKEN = prevToken;
    if (prevPublic === undefined) delete process.env.MOTION_MASTER_PUBLIC_URL;
    else process.env.MOTION_MASTER_PUBLIC_URL = prevPublic;
  }
});
