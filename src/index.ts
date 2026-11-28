import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { buildServer } from "./tools";

const ENDPOINT = "https://mcp.wordlecup.today/mcp";
const GUIDE = "https://wordlecup.today/en/football-mcp-server/";
const REPO = "https://github.com/AIdevdoer/wordlecup-mcp";

const CORS: Record<string, string> = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
  "access-control-allow-headers": "content-type, accept, authorization, mcp-session-id, mcp-protocol-version, last-event-id",
  "access-control-expose-headers": "mcp-session-id, mcp-protocol-version",
};

function withCors(res: Response): Response {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(CORS)) out.headers.set(k, v);
  return out;
}

const HOME = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Wordlecup MCP server: football, NBA and NFL player data</title>
<meta name="description" content="Free remote MCP server with football (soccer), NBA and NFL player data and Wordle-style player comparisons from wordlecup.today. No API key.">
<link rel="canonical" href="${GUIDE}">
<style>body{margin:0;background:#0f1411;color:#e8efe9;font:16px/1.6 system-ui,sans-serif}main{max-width:720px;margin:0 auto;padding:40px 16px}a{color:#5fd38a}code,pre{font-family:ui-monospace,Menlo,monospace;background:#18211b;border-radius:6px}code{padding:2px 6px}pre{padding:12px;overflow-x:auto}</style></head>
<body><main>
<h1>Wordlecup MCP server</h1>
<p>A free, read-only remote MCP server that gives AI assistants football (soccer), NBA and NFL player data from <a href="https://wordlecup.today/">wordlecup.today</a>, the daily player-guessing game. Search players, look up a profile, or compare two footballers with Wordlecup's 8 color clues.</p>
<p>Endpoint (Streamable HTTP, no auth): <code>${ENDPOINT}</code></p>
<h2>Tools</h2>
<ul><li><code>search_players</code></li><li><code>get_player</code></li><li><code>compare_players</code></li><li><code>list_games</code></li><li><code>how_to_play</code></li></ul>
<h2>Connect</h2>
<p>Claude Code:</p><pre>claude mcp add --transport http wordlecup ${ENDPOINT}</pre>
<p>Claude (web / desktop): Settings → Connectors → Add custom connector. Cursor and other clients with remote-server support:</p><pre>{
  "mcpServers": {
    "wordlecup": { "url": "${ENDPOINT}" }
  }
}</pre>
<p>Setup guide: <a href="${GUIDE}">wordlecup.today/en/football-mcp-server</a> · Source: <a href="${REPO}">GitHub</a></p>
</main></body></html>`;

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });

    if (url.pathname === "/mcp") {
      // Stateless: a fresh server + transport per request.
      const server = buildServer();
      const transport = new WebStandardStreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
        enableJsonResponse: true,
      });
      await server.connect(transport);
      const res = await transport.handleRequest(request);
      return withCors(res);
    }

    if (url.pathname === "/" && request.method === "GET") {
      return new Response(HOME, {
        headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=3600" },
      });
    }

    if (url.pathname === "/robots.txt") {
      return new Response("User-agent: *\nAllow: /\n", { headers: { "content-type": "text/plain" } });
    }

    return new Response("Not found. MCP endpoint: " + ENDPOINT, { status: 404 });
  },
};
