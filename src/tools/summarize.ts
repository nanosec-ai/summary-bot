import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT } from "../prompt/system.js";
import type { SummarizeInput, SummarizeOutput } from "../types/index.js";

const client = new Anthropic();

function formatInput(input: SummarizeInput): string {
  let prompt = `Summarize the following document:\n\n${input.text}`;
  if (input.max_length) {
    prompt += `\n\nMaximum summary length: ${input.max_length} words`;
  }
  if (input.format) {
    prompt += `\n\nFormat: ${input.format}`;
  }
  return prompt;
}

function parseOutput(raw: string): SummarizeOutput {
  const cleaned = raw.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
  return JSON.parse(cleaned) as SummarizeOutput;
}

export async function handleSummarize(input: SummarizeInput): Promise<SummarizeOutput> {
  const msg = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: formatInput(input) }],
  });

  const raw = msg.content[0].type === "text" ? msg.content[0].text : "";
  return parseOutput(raw);
}
