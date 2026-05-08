import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";
import { analyzeChannelWithOpenAI } from "@/services/channel-analysis";
import { collectYoutubeChannelData, YoutubeCollectionError } from "@/services/youtube";
import type { CollectedChannelData } from "@/types/youtube";

vi.mock("@/services/channel-analysis", () => ({
  analyzeChannelWithOpenAI: vi.fn()
}));

vi.mock("@/services/youtube", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/youtube")>();
  return {
    ...actual,
    collectYoutubeChannelData: vi.fn()
  };
});

const collected: CollectedChannelData = {
  channel: {
    id: "UC123",
    title: "Focus Lab",
    description: "",
    publishedAt: "",
    topics: []
  },
  recentVideos: [],
  collectedAt: "2026-05-08T00:00:00Z"
};

const analysis = {
  summary: "요약",
  audience: "시청자",
  positioning: "포지셔닝",
  contentPatterns: ["패턴"],
  opportunities: ["기회"],
  risks: ["리스크"],
  nextActions: ["액션"]
};

describe("POST /api/analyze", () => {
  beforeEach(() => {
    vi.mocked(collectYoutubeChannelData).mockReset();
    vi.mocked(analyzeChannelWithOpenAI).mockReset();
  });

  it("collects YouTube data and returns analysis for a channelUrl request", async () => {
    vi.mocked(collectYoutubeChannelData).mockResolvedValue(collected);
    vi.mocked(analyzeChannelWithOpenAI).mockResolvedValue(analysis);

    const response = await POST(
      new Request("http://localhost/api/analyze", {
        method: "POST",
        body: JSON.stringify({ channelUrl: "@focuslab" })
      })
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(collectYoutubeChannelData).toHaveBeenCalledWith("@focuslab");
    expect(analyzeChannelWithOpenAI).toHaveBeenCalledWith(collected);
    expect(body).toMatchObject({
      data: collected,
      analysis
    });
  });

  it("rejects invalid request bodies with 400", async () => {
    const response = await POST(
      new Request("http://localhost/api/analyze", {
        method: "POST",
        body: JSON.stringify({ channelUrl: "" })
      })
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "YouTube 채널 URL 또는 @handle을 입력한 뒤 다시 시도해 주세요."
    });
  });

  it("maps YouTube collection errors to their HTTP status", async () => {
    vi.mocked(collectYoutubeChannelData).mockRejectedValue(
      new YoutubeCollectionError("YouTube 채널을 찾지 못했습니다.", 404)
    );

    const response = await POST(
      new Request("http://localhost/api/analyze", {
        method: "POST",
        body: JSON.stringify({ channelUrl: "@missing" })
      })
    );

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: "YouTube 채널을 찾지 못했습니다."
    });
  });
});
