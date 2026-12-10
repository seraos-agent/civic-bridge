import http from "node:http";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { once } from "node:events";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { readFile, realpath, stat } from "node:fs/promises";

const HOST = "127.0.0.1";
const DEFAULT_PORT = 8080;
const MAX_REQUEST_BYTES = 1024 * 1024;
const UPSTREAM_TIMEOUT_MS = 90_000;
const MAX_OUTPUT_TOKENS = 1_536;
const SITE_MODEL = "alibaba/qwen3.8-flash";
const DASHSCOPE_MODEL = "qwen3.8-flash";
const DASHSCOPE_BASE = "https://dashscope-intl.aliyuncs.com/compatible-mode/v1";
const LOCAL_LLM_PATH = "/local-llm/v1/chat/completions";
const WORKER_CSP = "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'";

const scriptFolder = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptFolder, "..");
const siteRoot = await realpath(path.join(repositoryRoot, "sites", "civic-bridge_agentified"));
const envFile = path.join(repositoryRoot, ".env.local");
const manifestFile = path.join(siteRoot, "agent-manifest.json");

try {
  process.loadEnvFile(envFile);
} catch {
  fail(`Could not read ${envFile}. Create it with DASHSCOPE_API_KEY=your_key.`);
}

const apiKey = String(process.env.DASHSCOPE_API_KEY || "").trim();
if (!apiKey) {
  fail(`DASHSCOPE_API_KEY is empty in ${envFile}.`);
}

const port = parsePort(process.argv.slice(2));
const manifestTemplate = JSON.parse(await readFile(manifestFile, "utf8"));
const publicPaths = publishedPaths(manifestTemplate);

const server = http.createServer((request, response) => {
  answer(request, response).catch((error) => {
    if (!response.headersSent) {
      send(response, request.method, 500, { "Content-Type": "text/plain; charset=utf-8" }, "Server error");
    } else if (!response.writableEnded) {
      response.destroy();
    }
    if (error?.name !== "AbortError" && error?.code !== "ERR_STREAM_PREMATURE_CLOSE") {
      console.error(`Request failed: ${error?.message || "unknown error"}`);
    }
  });
});

server.listen(port, HOST);
await once(server, "listening");
const activePort = server.address().port;
const localOrigin = `http://${HOST}:${activePort}`;

console.log(`Civic Bridge with local Qwen: ${localOrigin}/`);
console.log(`Model: ${DASHSCOPE_MODEL} through DashScope International`);
console.log("The API key stays in this Node process and is never sent to the browser.");
console.log("Press Ctrl+C to stop.");

async function answer(request, response) {
  let url;
  try {
    url = new URL(request.url, localOrigin);
  } catch {
    sendText(response, request.method, 400, "Bad request");
    return;
  }

  if (url.pathname.startsWith("/local-llm/")) {
    await answerLlm(request, response, url.pathname);
    return;
  }

  await answerStatic(request, response, url.pathname);
}

async function answerLlm(request, response, pathname) {
  if (pathname !== LOCAL_LLM_PATH) {
    sendText(response, request.method, 404, "Not found");
    return;
  }
  if (request.method !== "POST") {
    send(response, request.method, 405, {
      Allow: "POST",
      "Content-Type": "text/plain; charset=utf-8",
    }, "Method not allowed");
    return;
  }
  if (request.headers.authorization !== undefined) {
    sendText(response, request.method, 400, "Do not send an API key to the local proxy.");
    return;
  }
  if (request.headers.origin && request.headers.origin !== localOrigin) {
    sendText(response, request.method, 403, "This local proxy accepts only its Civic Bridge page.");
    return;
  }
  if (request.headers.host !== `${HOST}:${activePort}`) {
    sendText(response, request.method, 403, "Invalid local host.");
    return;
  }
  if (!String(request.headers["content-type"] || "").toLowerCase().startsWith("application/json")) {
    sendText(response, request.method, 415, "Content-Type must be application/json.");
    return;
  }

  let requestBody;
  try {
    requestBody = JSON.parse(await readRequestBody(request));
  } catch (error) {
    const status = error?.status || 400;
    sendText(response, request.method, status, status === 413 ? "Request is too large." : "Invalid JSON request.");
    return;
  }

  let upstreamBody;
  try {
    upstreamBody = buildUpstreamBody(requestBody);
  } catch (error) {
    sendText(response, request.method, 400, error.message);
    return;
  }

  const abortController = new AbortController();
  const timeout = setTimeout(() => abortController.abort(), UPSTREAM_TIMEOUT_MS);
  response.on("close", () => {
    if (!response.writableEnded) abortController.abort();
  });

  let upstream;
  try {
    upstream = await fetch(`${DASHSCOPE_BASE}/chat/completions`, {
      method: "POST",
      headers: {
        Accept: "text/event-stream",
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(upstreamBody),
      signal: abortController.signal,
    });
  } catch (error) {
    clearTimeout(timeout);
    if (error?.name === "AbortError") {
      if (!response.headersSent) sendText(response, request.method, 504, "Local Qwen request timed out.");
      return;
    }
    sendText(response, request.method, 502, "Could not reach the local Qwen provider.");
    return;
  }

  if (!upstream.ok) {
    clearTimeout(timeout);
    await upstream.body?.cancel().catch(() => {});
    const message = upstream.status === 429
      ? "The local Qwen allowance or rate limit was reached."
      : upstream.status === 401 || upstream.status === 403
        ? "The local Qwen provider rejected its server-side key."
        : "The local Qwen provider request failed.";
    sendText(response, request.method, upstream.status === 429 ? 429 : 502, message);
    return;
  }

  const contentType = upstream.headers.get("content-type") || "text/event-stream; charset=utf-8";
  response.writeHead(200, {
    "Cache-Control": "no-store",
    "Content-Type": contentType,
    "X-Content-Type-Options": "nosniff",
    "X-Nsdeploy-LLM-Route": "dashscope-local-proxy",
  });

  try {
    await pipeline(Readable.fromWeb(upstream.body), response);
  } finally {
    clearTimeout(timeout);
  }
}

function buildUpstreamBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("Request body must be an object.");
  }
  if (body.model !== SITE_MODEL) {
    throw new Error(`Only ${SITE_MODEL} is allowed by this local proxy.`);
  }
  if (body.stream !== true) {
    throw new Error("Streaming is required.");
  }
  if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 100) {
    throw new Error("Messages must contain between 1 and 100 entries.");
  }

  const upstream = {
    model: DASHSCOPE_MODEL,
    messages: body.messages.map(sanitizeMessage),
    stream: true,
    enable_thinking: false,
    max_tokens: MAX_OUTPUT_TOKENS,
  };

  if (body.tools !== undefined) {
    if (!Array.isArray(body.tools) || body.tools.length > 64) {
      throw new Error("Tools must be an array with at most 64 entries.");
    }
    upstream.tools = body.tools.map(sanitizeTool);
    upstream.tool_choice = "auto";
  }
  return upstream;
}

function sanitizeMessage(message) {
  if (!message || typeof message !== "object" || Array.isArray(message)) {
    throw new Error("Every message must be an object.");
  }
  const roles = new Set(["system", "user", "assistant", "tool"]);
  if (!roles.has(message.role)) {
    throw new Error("A message has an unsupported role.");
  }
  if (message.content !== null && typeof message.content !== "string") {
    throw new Error("Message content must be text or null.");
  }

  const clean = { role: message.role, content: message.content };
  if (typeof message.name === "string") clean.name = message.name.slice(0, 128);
  if (message.role === "tool") {
    if (typeof message.tool_call_id !== "string" || !message.tool_call_id) {
      throw new Error("Tool messages need a tool_call_id.");
    }
    clean.tool_call_id = message.tool_call_id;
  }
  if (message.role === "assistant" && message.tool_calls !== undefined) {
    if (!Array.isArray(message.tool_calls) || message.tool_calls.length > 32) {
      throw new Error("Assistant tool calls are invalid.");
    }
    clean.tool_calls = message.tool_calls.map((call) => {
      if (!call || call.type !== "function" || typeof call.id !== "string"
          || !call.function || typeof call.function.name !== "string"
          || typeof call.function.arguments !== "string") {
        throw new Error("An assistant tool call is invalid.");
      }
      return {
        id: call.id,
        type: "function",
        function: {
          name: call.function.name,
          arguments: call.function.arguments,
        },
        ...(call.extra_content ? { extra_content: call.extra_content } : {}),
      };
    });
  }
  return clean;
}

function sanitizeTool(tool) {
  if (!tool || tool.type !== "function" || !tool.function
      || typeof tool.function.name !== "string"
      || typeof tool.function.description !== "string"
      || !tool.function.parameters || typeof tool.function.parameters !== "object") {
    throw new Error("A tool definition is invalid.");
  }
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(tool.function.name)) {
    throw new Error("A tool name is invalid.");
  }
  return {
    type: "function",
    function: {
      name: tool.function.name,
      description: tool.function.description,
      parameters: tool.function.parameters,
    },
  };
}

async function readRequestBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_REQUEST_BYTES) {
      const error = new Error("Request too large");
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function answerStatic(request, response, urlPath) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    send(response, request.method, 405, {
      Allow: "GET, HEAD",
      "Content-Type": "text/plain; charset=utf-8",
    }, "Method not allowed");
    return;
  }

  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    sendText(response, request.method, 400, "Bad request");
    return;
  }

  if (decoded === "/agent-manifest.json") {
    const manifest = structuredClone(manifestTemplate);
    manifest.llm_router = {
      ...manifest.llm_router,
      base_url: `${localOrigin}/local-llm/v1`,
      publisher_funded: true,
      mock: false,
    };
    const body = `${JSON.stringify(manifest, null, 2)}\n`;
    send(response, request.method, 200, {
      "Access-Control-Allow-Origin": "*",
      "Content-Type": "application/json; charset=utf-8",
    }, body);
    return;
  }

  const file = await resolveStaticFile(decoded);
  if (file === null) {
    sendText(response, request.method, 403, "Forbidden");
    return;
  }

  let info;
  try {
    info = await stat(file);
  } catch {
    sendText(response, request.method, 404, "Not found");
    return;
  }

  if (info.isDirectory()) {
    if (!urlPath.endsWith("/")) {
      send(response, request.method, 301, { Location: `${urlPath}/` }, "");
      return;
    }
    await sendStaticFile(request, response, urlPath, path.join(file, "index.html"));
    return;
  }
  await sendStaticFile(request, response, urlPath, file);
}

async function resolveStaticFile(decoded) {
  if (decoded.includes("\0")) return null;
  const target = path.resolve(siteRoot, `.${path.sep}${decoded}`);
  if (!insideSite(target)) return null;
  try {
    const real = await realpath(target);
    return insideSite(real) ? real : null;
  } catch {
    return target;
  }
}

function insideSite(target) {
  return target === siteRoot || target.startsWith(`${siteRoot}${path.sep}`);
}

async function sendStaticFile(request, response, urlPath, file) {
  let body;
  try {
    body = await readFile(file);
  } catch {
    sendText(response, request.method, 404, "Not found");
    return;
  }
  const headers = { "Content-Type": contentType(file) };
  if (publicPaths.has(urlPath)) headers["Access-Control-Allow-Origin"] = "*";
  if (urlPath === "/runtime/sandbox-worker.js") headers["Content-Security-Policy"] = WORKER_CSP;
  send(response, request.method, 200, headers, body);
}

function sendText(response, method, status, body) {
  send(response, method, status, { "Content-Type": "text/plain; charset=utf-8" }, body);
}

function send(response, method, status, headers, body) {
  const output = Buffer.isBuffer(body) ? body : Buffer.from(String(body));
  response.writeHead(status, {
    "Cache-Control": "no-store",
    "Content-Length": output.length,
    "X-Content-Type-Options": "nosniff",
    ...headers,
  });
  response.end(method === "HEAD" ? "" : output);
}

function publishedPaths(manifest) {
  const paths = new Set(["/agent-manifest.json", "/links.json", "/agent-mcp.json"]);
  for (const network of manifest.networks || []) {
    const file = typeof network?.hocon === "string" ? network.hocon : "";
    if (file && !/^[a-z][a-z0-9+.-]*:/i.test(file)) {
      paths.add(`/${file.replace(/^(\.\/|\/)+/, "")}`);
    }
  }
  const protocol = String(manifest.linking?.protocol || "");
  const match = protocol.match(/^([a-z][a-z0-9-]*)-link\/v1$/);
  if (match) {
    paths.add(`/.well-known/${match[1]}.json`);
    paths.add(`/.well-known/${match[1]}-agent.json`);
  }
  return paths;
}

function contentType(file) {
  const types = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".txt": "text/plain; charset=utf-8",
    ".md": "text/markdown; charset=utf-8",
    ".woff2": "font/woff2",
  };
  return types[path.extname(file).toLowerCase()] || "application/octet-stream";
}

function parsePort(args) {
  if (args.length === 0) return DEFAULT_PORT;
  if (args.length !== 2 || args[0] !== "--port") {
    fail("Usage: node scripts/serve-civic-bridge-qwen.mjs [--port 8080]");
  }
  const parsed = Number(args[1]);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 65_535) {
    fail("Port must be an integer from 0 to 65535.");
  }
  return parsed;
}

function fail(message) {
  console.error(message);
  process.exit(1);
}
