import { createMcpExpressApp } from "@modelcontextprotocol/express";
import { NodeStreamableHTTPServerTransport } from "@modelcontextprotocol/node";
import type { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import cors from "cors";
import type { NextFunction, Request, Response } from "express";
import { createServer } from "./server.js";
import { aggregateMetrics } from "./src/game/metrics.js";
import { store } from "./src/game/store.js";

function requireApiKey(req: Request, res: Response, next: NextFunction) {
  const expected = process.env.MCP_API_KEY;
  if (!expected) return next();
  const provided =
    req.header("x-api-key") ?? req.header("authorization")?.replace(/^Bearer\s+/i, "");
  if (provided !== expected) {
    res.status(401).json({ error: "unauthorized" });
    return;
  }
  next();
}

export async function startStreamableHTTPServer(
  createServerFn: () => McpServer,
): Promise<void> {
  const port = Number.parseInt(process.env.PORT ?? "3001", 10);
  const app = createMcpExpressApp({ host: "0.0.0.0" });
  app.use(cors());

  // Validation metrics are never public: disabled unless METRICS_API_KEY is set.
  app.get("/metrics", (req: Request, res: Response) => {
    const expected = process.env.METRICS_API_KEY;
    if (!expected) {
      res.status(404).json({ error: "not_found" });
      return;
    }
    const provided =
      req.header("x-api-key") ?? req.header("authorization")?.replace(/^Bearer\s+/i, "");
    if (provided !== expected) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    res.json(aggregateMetrics(store.all()));
  });

  app.get("/health", (_req: Request, res: Response) => {
    res.json({ ok: true, service: "investigation-game", version: "0.1.0" });
  });

  app.all("/mcp", requireApiKey, async (req: Request, res: Response) => {
    const server = createServerFn();
    const transport = new NodeStreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });
    res.on("close", () => {
      transport.close().catch(() => {});
      server.close().catch(() => {});
    });
    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      console.error("MCP error:", error);
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: "2.0",
          error: { code: -32603, message: "Internal server error" },
          id: null,
        });
      }
    }
  });

  const httpServer = app.listen(port, () => {
    console.log(`MCP server listening on http://localhost:${port}/mcp`);
  });
  const shutdown = () => httpServer.close(() => process.exit(0));
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

export async function startStdioServer(createServerFn: () => McpServer): Promise<void> {
  await createServerFn().connect(new StdioServerTransport());
}

async function main() {
  if (process.argv.includes("--stdio")) {
    await startStdioServer(createServer);
  } else {
    await startStreamableHTTPServer(createServer);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
