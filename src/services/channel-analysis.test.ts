import { describe, expect, it } from "vitest";
import { buildChannelAnalysisPrompt, buildFallbackAnalysis } from "./channel-analysis";
import type { CollectedChannelData } from "@/types/youtube";

const collected: CollectedChannelData = {
  channel: {
    id: "UC123",
    title: "Focus Lab",
    description: "Deep work and productivity experiments",
    publishedAt: "2020-01-01T00:00:00Z",
    customUrl: "@focuslab",
    thumbnailUrl: "https://example.com/thumb.jpg",
    subscriberCount: 120000,
    viewCount: 4500000,
    videoCount: 120,
    country: "KR",
    topics: ["Lifestyle"]
  },
  recentVideos: [
    {
      id: "v1",
      title: "How I plan a week",
      publishedAt: "2026-04-01T00:00:00Z",
      description: "Planning system",
      thumbnailUrl: "https://example.com/v1.jpg",
      viewCount: 210000,
      likeCount: 8300,
      commentCount: 520,
      duration: "PT12M30S"
    },
    {
      id: "v2",
      title: "Desk setup",
      publishedAt: "2026-03-20T00:00:00Z",
      description: "Tools",
      thumbnailUrl: "https://example.com/v2.jpg",
      viewCount: 90000,
      likeCount: 4100,
      commentCount: 230,
      duration: "PT8M"
    }
  ],
  collectedAt: "2026-05-08T00:00:00Z"
};

describe("channel analysis helpers", () => {
  it("builds a compact Korean analysis prompt with channel and video data", () => {
    const prompt = buildChannelAnalysisPrompt(collected);

    expect(prompt).toContain("Focus Lab");
    expect(prompt).toContain("최근 영상");
    expect(prompt).toContain("How I plan a week");
    expect(prompt.length).toBeLessThan(5000);
  });

  it("creates a deterministic fallback analysis from collected data", () => {
    const analysis = buildFallbackAnalysis(collected);

    expect(analysis.summary).toContain("Focus Lab");
    expect(analysis.opportunities.length).toBeGreaterThan(0);
    expect(analysis.contentPatterns[0]).toContain("평균 조회수");
  });
});
