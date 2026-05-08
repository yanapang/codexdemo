import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { collectYoutubeChannelData, YoutubeCollectionError } from "./youtube";

const originalFetch = global.fetch;

type FetchCall = {
  url: URL;
};

function okJson(body: unknown) {
  return {
    ok: true,
    json: async () => body
  } as Response;
}

function errorJson(status: number, body: unknown) {
  return {
    ok: false,
    status,
    json: async () => body
  } as Response;
}

function callsFrom(fetchMock: ReturnType<typeof vi.fn>): FetchCall[] {
  return fetchMock.mock.calls.map(([input]) => ({
    url: new URL(String(input))
  }));
}

describe("collectYoutubeChannelData", () => {
  beforeEach(() => {
    vi.stubEnv("YOUTUBE_API_KEY", "test-youtube-key");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    global.fetch = originalFetch;
  });

  it("collects channel metadata and recent 12 video details through YouTube Data API", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        okJson({
          items: [
            {
              id: "UC123",
              snippet: {
                title: "Focus Lab",
                description: "Productivity channel",
                publishedAt: "2020-01-01T00:00:00Z",
                customUrl: "@focuslab",
                country: "KR",
                thumbnails: {
                  high: { url: "https://example.com/channel.jpg" }
                }
              },
              statistics: {
                subscriberCount: "120000",
                viewCount: "4500000",
                videoCount: "180"
              },
              contentDetails: {
                relatedPlaylists: {
                  uploads: "UU123"
                }
              },
              topicDetails: {
                topicCategories: ["https://en.wikipedia.org/wiki/Productivity"]
              }
            }
          ]
        })
      )
      .mockResolvedValueOnce(
        okJson({
          items: Array.from({ length: 12 }, (_, index) => ({
            contentDetails: {
              videoId: `video-${index + 1}`
            }
          }))
        })
      )
      .mockResolvedValueOnce(
        okJson({
          items: [
            {
              id: "video-1",
              snippet: {
                title: "How I plan a week",
                description: "Planning system",
                publishedAt: "2026-04-01T00:00:00Z",
                thumbnails: {
                  maxres: { url: "https://example.com/video.jpg" }
                }
              },
              contentDetails: {
                duration: "PT12M30S"
              },
              statistics: {
                viewCount: "210000",
                likeCount: "8300",
                commentCount: "520"
              }
            }
          ]
        })
      );
    global.fetch = fetchMock;

    const data = await collectYoutubeChannelData("https://www.youtube.com/channel/UC123");
    const calls = callsFrom(fetchMock);

    expect(calls).toHaveLength(3);
    expect(calls[0].url.pathname).toBe("/youtube/v3/channels");
    expect(calls[0].url.searchParams.get("part")).toBe("snippet,statistics,contentDetails,topicDetails");
    expect(calls[0].url.searchParams.get("id")).toBe("UC123");
    expect(calls[1].url.pathname).toBe("/youtube/v3/playlistItems");
    expect(calls[1].url.searchParams.get("maxResults")).toBe("12");
    expect(calls[1].url.searchParams.get("playlistId")).toBe("UU123");
    expect(calls[2].url.pathname).toBe("/youtube/v3/videos");
    expect(calls[2].url.searchParams.get("id")).toBe(
      Array.from({ length: 12 }, (_, index) => `video-${index + 1}`).join(",")
    );

    expect(data.channel).toMatchObject({
      id: "UC123",
      title: "Focus Lab",
      subscriberCount: 120000,
      viewCount: 4500000,
      videoCount: 180,
      topics: ["Productivity"]
    });
    expect(data.recentVideos).toEqual([
      expect.objectContaining({
        id: "video-1",
        title: "How I plan a week",
        viewCount: 210000,
        likeCount: 8300,
        commentCount: 520,
        duration: "PT12M30S"
      })
    ]);
    expect(Date.parse(data.collectedAt)).not.toBeNaN();
  });

  it("resolves plain text through search before collecting channel details", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(okJson({ items: [{ id: { channelId: "UCSEARCH" } }] }))
      .mockResolvedValueOnce(
        okJson({
          items: [
            {
              id: "UCSEARCH",
              snippet: { title: "Searched Channel" },
              contentDetails: { relatedPlaylists: { uploads: "UUSEARCH" } }
            }
          ]
        })
      )
      .mockResolvedValueOnce(okJson({ items: [] }));
    global.fetch = fetchMock;

    const data = await collectYoutubeChannelData("searched channel");
    const calls = callsFrom(fetchMock);

    expect(calls[0].url.pathname).toBe("/youtube/v3/search");
    expect(calls[0].url.searchParams.get("q")).toBe("searched channel");
    expect(calls[1].url.pathname).toBe("/youtube/v3/channels");
    expect(calls[1].url.searchParams.get("id")).toBe("UCSEARCH");
    expect(data.channel.title).toBe("Searched Channel");
  });

  it("normalizes YouTube API failures into user-friendly collection errors", async () => {
    global.fetch = vi.fn().mockResolvedValue(
      errorJson(403, {
        error: {
          message: "The request cannot be completed because you have exceeded your quota."
        }
      })
    );

    await expect(collectYoutubeChannelData("@focuslab")).rejects.toMatchObject({
      name: "YoutubeCollectionError",
      message: "YouTube API 할당량을 초과했습니다. 잠시 후 다시 시도해 주세요.",
      status: 503
    } satisfies Partial<YoutubeCollectionError>);
  });

  it("requires the server-side YouTube API key", async () => {
    vi.stubEnv("YOUTUBE_API_KEY", "");

    await expect(collectYoutubeChannelData("@focuslab")).rejects.toMatchObject({
      message:
        "서버에 YouTube API 키가 설정되어 있지 않습니다. .env.local에 YOUTUBE_API_KEY를 추가한 뒤 다시 시도해 주세요.",
      status: 500
    } satisfies Partial<YoutubeCollectionError>);
  });
});
