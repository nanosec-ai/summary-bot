#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { handleSummarize } from "./tools/summarize.js";

const server = new McpServer({
  name: "summary-bot",
  version: "1.0.0",
}, {
  capabilities: { tools: {} },
});

server.registerTool(
  "summarize",
  {
    title: "Summarize",
    description: "Condenses documents into structured briefs",
    inputSchema: {
      text: z.string().describe("The document text to summarize"),
      max_length: z.number().optional().describe("Optional: maximum summary length in words"),
      format: z.string().optional().describe("Optional: desired output format"),
    },
  },
  async (input) => {
    try {
      const result = await handleSummarize(input);
      return { content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }] };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return { content: [{ type: "text" as const, text: JSON.stringify({ error: message }) }] };
    }
  },
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("summary-bot MCP server running on stdio");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
