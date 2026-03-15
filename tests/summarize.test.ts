import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname2 = dirname(fileURLToPath(import.meta.url));

const { createMock } = vi.hoisted(() => {
  const createMock = vi.fn();
  return { createMock };
});

vi.mock("@anthropic-ai/sdk", () => {
  return {
    default: class Anthropic {
      messages = { create: createMock };
    },
  };
});

import { handleSummarize } from "../src/tools/summarize.js";
import type { SummarizeOutput } from "../src/types/index.js";

function loadFixture(name: string): string {
  return readFileSync(join(__dirname2, "fixtures", name), "utf-8");
}

function mockResponse(output: SummarizeOutput) {
  createMock.mockResolvedValueOnce({
    content: [{ type: "text", text: JSON.stringify(output) }],
  });
}

describe("summarize", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("summarizes short email preserving action items", async () => {
    const fixture = loadFixture("short_email.txt");
    const expected: SummarizeOutput = {
      summary: "Sarah requests a Thursday 2pm meeting to approve the $45,000 Q3 digital marketing campaign budget before end of week.",
      key_findings: [
        "$45,000 budget allocation needed for new digital campaign",
        "Deadline: approval needed before end of week",
      ],
      action_items: [
        "Confirm availability for Thursday 2pm meeting by tomorrow",
        "Approve $45,000 Q3 marketing budget allocation",
      ],
      original_length: 42,
      summary_length: 22,
      compression_ratio: "2:1",
    };
    mockResponse(expected);

    const result = await handleSummarize({ text: fixture });

    expect(result.action_items.length).toBeGreaterThanOrEqual(1);
    expect(result.summary).toBeTruthy();
    expect(result.key_findings.length).toBeGreaterThanOrEqual(1);
  });

  it("summarizes long report with key findings", async () => {
    const fixture = loadFixture("long_report.md");
    const expected: SummarizeOutput = {
      summary: "Q3 infrastructure costs rose 23% to $127K/month, driven by 340% data transfer spike from the video pipeline. Uptime held at 99.94%. Auto-scaling saved $34K. CDN caching projected to cut transfer costs 60-70%. Q4 budget overrun of $89K projected without intervention.",
      key_findings: [
        "Cloud costs up 23% QoQ, reaching $127,000 in September",
        "Data transfer costs spiked 340% due to video processing pipeline",
        "Database latency increased from 45ms to 78ms",
        "System uptime at 99.94%, exceeding 99.9% SLA",
        "Auto-scaling saved $34,000 over the quarter",
        "Projected Q4 budget overrun of $89,000",
      ],
      action_items: [
        "Implement CDN caching layer for video assets (60-70% transfer cost reduction)",
        "Optimize indexes for five slowest database queries",
        "Migrate legacy batch jobs to reserved instances ($12,000/month savings)",
        "CDN implementation plan due October 15th",
        "Database optimization scheduled for Sprint 47",
      ],
      original_length: 210,
      summary_length: 45,
      compression_ratio: "5:1",
    };
    mockResponse(expected);

    const result = await handleSummarize({ text: fixture });

    expect(result.key_findings.length).toBeGreaterThanOrEqual(3);
    expect(result.summary).toBeTruthy();
    expect(result.action_items.length).toBeGreaterThanOrEqual(1);
  });

  it("extracts action items from meeting notes", async () => {
    const fixture = loadFixture("meeting_notes.txt");
    const expected: SummarizeOutput = {
      summary: "Product team pushed mobile app launch to Oct 15 (accessibility issues). Enterprise API rate limit increasing from 100 to 500 req/min. Analytics pipeline 70% migrated, revenue dashboard prioritized. Automated regression tests approved for CI pipeline.",
      key_findings: [
        "Mobile app launch delayed from Oct 1 to Oct 15 due to accessibility issues",
        "Enterprise rate limit increasing from 100 to 500 requests/minute",
        "Analytics pipeline migration 70% complete",
        "Automated regression tests will block releases",
      ],
      action_items: [
        "Priya: Updated settings screen mockups by Friday Sept 15",
        "Jake: Deploy enterprise rate limit increase by Wednesday Sept 18",
        "Lisa: Complete revenue dashboard migration this week",
        "Tom: Automated regression test suite by September 30",
        "Maria: Send revised launch timeline to stakeholders by Monday Sept 15",
      ],
      original_length: 195,
      summary_length: 40,
      compression_ratio: "5:1",
    };
    mockResponse(expected);

    const result = await handleSummarize({ text: fixture });

    expect(result.action_items.length).toBeGreaterThanOrEqual(3);
    expect(result.action_items.some((a) => a.includes("Priya") || a.includes("Jake") || a.includes("Lisa") || a.includes("Tom") || a.includes("Maria"))).toBe(true);
    expect(result.summary).toBeTruthy();
  });

  it("validates output schema structure", async () => {
    const expected: SummarizeOutput = {
      summary: "Brief test summary.",
      key_findings: ["Finding one"],
      action_items: ["Action one"],
      original_length: 10,
      summary_length: 3,
      compression_ratio: "3:1",
    };
    mockResponse(expected);

    const result = await handleSummarize({
      text: "This is a short test document for schema validation.",
    });

    expect(result).toHaveProperty("summary");
    expect(result).toHaveProperty("key_findings");
    expect(result).toHaveProperty("action_items");
    expect(result).toHaveProperty("original_length");
    expect(result).toHaveProperty("summary_length");
    expect(result).toHaveProperty("compression_ratio");
    expect(typeof result.summary).toBe("string");
    expect(Array.isArray(result.key_findings)).toBe(true);
    expect(Array.isArray(result.action_items)).toBe(true);
    expect(typeof result.original_length).toBe("number");
    expect(typeof result.summary_length).toBe("number");
    expect(typeof result.compression_ratio).toBe("string");
  });
});
