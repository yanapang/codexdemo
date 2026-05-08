import { parseYoutubeChannelInput } from "@/lib/youtube-url";
import type { CollectedChannelData, YoutubeChannel, YoutubeVideo } from "@/types/youtube";

export class YoutubeCollectionError extends Error {
  constructor(
    message: string,
    readonly status: number = 500
  ) {
    super(message);
    this.name = "YoutubeCollectionError";
  }
}

type YoutubeListResponse<T> = {
  items?: T[];
  error?: {
    message?: string;
    code?: number;
    status?: string;
  };
};

type YoutubeChannelItem = {
  id: string;
  snippet?: {
    title?: string;
    description?: string;
    publishedAt?: string;
    customUrl?: string;
    country?: string;
    thumbnails?: Record<string, { url?: string }>;
  };
  statistics?: {
    subscriberCount?: string;
    viewCount?: string;
    videoCount?: string;
    hiddenSubscriberCount?: boolean;
  };
  contentDetails?: {
    relatedPlaylists?: {
      uploads?: string;
    };
  };
  topicDetails?: {
    topicCategories?: string[];
  };
};

type PlaylistItem = {
  contentDetails?: {
    videoId?: string;
  };
};

type VideoItem = {
  id: string;
  snippet?: {
    title?: string;
    description?: string;
    publishedAt?: string;
    thumbnails?: Record<string, { url?: string }>;
  };
  contentDetails?: {
    duration?: string;
  };
  statistics?: {
    viewCount?: string;
    likeCount?: string;
    commentCount?: string;
  };
};

export async function collectYoutubeChannelData(channelInput: string): Promise<CollectedChannelData> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    throw new YoutubeCollectionError(
      "서버에 YouTube API 키가 설정되어 있지 않습니다. .env.local에 YOUTUBE_API_KEY를 추가한 뒤 다시 시도해 주세요.",
      500
    );
  }

  const lookup = parseYoutubeChannelInput(channelInput);
  const channelItem = await fetchChannel(lookup, apiKey);
  const channel = mapChannel(channelItem);
  const uploadsPlaylistId = channelItem.contentDetails?.relatedPlaylists?.uploads;
  const recentVideos = uploadsPlaylistId
    ? await fetchRecentVideos(uploadsPlaylistId, apiKey)
    : [];

  return {
    channel,
    recentVideos,
    collectedAt: new Date().toISOString()
  };
}

async function fetchChannel(
  lookup: ReturnType<typeof parseYoutubeChannelInput>,
  apiKey: string
): Promise<YoutubeChannelItem> {
  const params = new URLSearchParams({
    part: "snippet,statistics,contentDetails,topicDetails",
    key: apiKey
  });

  if (lookup.type === "channelId") {
    params.set("id", lookup.value);
  } else if (lookup.type === "handle") {
    params.set("forHandle", lookup.value);
  } else if (lookup.type === "username") {
    params.set("forUsername", lookup.value);
  } else {
    const channelId = await searchChannelId(lookup.value, apiKey);
    params.set("id", channelId);
  }

  const response = await youtubeGet<YoutubeListResponse<YoutubeChannelItem>>(
    `https://www.googleapis.com/youtube/v3/channels?${params.toString()}`
  );
  const channel = response.items?.[0];
  if (!channel) {
    throw new YoutubeCollectionError("YouTube 채널을 찾지 못했습니다. URL 또는 핸들을 확인해 주세요.", 404);
  }

  return channel;
}

async function searchChannelId(query: string, apiKey: string): Promise<string> {
  const params = new URLSearchParams({
    part: "snippet",
    type: "channel",
    maxResults: "1",
    q: query,
    key: apiKey
  });
  const response = await youtubeGet<
    YoutubeListResponse<{ id?: { channelId?: string } }>
  >(`https://www.googleapis.com/youtube/v3/search?${params.toString()}`);
  const channelId = response.items?.[0]?.id?.channelId;

  if (!channelId) {
    throw new YoutubeCollectionError("검색 결과에서 YouTube 채널을 찾지 못했습니다. 더 정확한 채널 URL을 입력해 주세요.", 404);
  }

  return channelId;
}

async function fetchRecentVideos(playlistId: string, apiKey: string): Promise<YoutubeVideo[]> {
  const playlistParams = new URLSearchParams({
    part: "contentDetails",
    playlistId,
    maxResults: "12",
    key: apiKey
  });
  const playlist = await youtubeGet<YoutubeListResponse<PlaylistItem>>(
    `https://www.googleapis.com/youtube/v3/playlistItems?${playlistParams.toString()}`
  );
  const ids = playlist.items?.map((item) => item.contentDetails?.videoId).filter(Boolean) ?? [];

  if (ids.length === 0) {
    return [];
  }

  const videoParams = new URLSearchParams({
    part: "snippet,statistics,contentDetails",
    id: ids.join(","),
    key: apiKey
  });
  const videos = await youtubeGet<YoutubeListResponse<VideoItem>>(
    `https://www.googleapis.com/youtube/v3/videos?${videoParams.toString()}`
  );

  return videos.items?.map(mapVideo) ?? [];
}

async function youtubeGet<T extends { error?: { message?: string } }>(url: string): Promise<T> {
  const response = await fetch(url, { next: { revalidate: 300 } });
  const payload = (await response.json()) as T;

  if (!response.ok) {
    throw normalizeYoutubeApiError(response.status, payload.error?.message);
  }

  return payload;
}

function normalizeYoutubeApiError(status: number, message?: string): YoutubeCollectionError {
  const lowerMessage = message?.toLowerCase() ?? "";

  if (status === 403 && (lowerMessage.includes("quota") || lowerMessage.includes("exceeded"))) {
    return new YoutubeCollectionError("YouTube API 할당량을 초과했습니다. 잠시 후 다시 시도해 주세요.", 503);
  }

  if (status === 400 && (lowerMessage.includes("api key") || lowerMessage.includes("key"))) {
    return new YoutubeCollectionError("YouTube API 키 설정을 확인해 주세요.", 500);
  }

  if (status === 404) {
    return new YoutubeCollectionError("YouTube 채널 또는 영상을 찾지 못했습니다.", 404);
  }

  if (status === 403) {
    return new YoutubeCollectionError("YouTube API 요청 권한이 없습니다. API 키 권한을 확인해 주세요.", 500);
  }

  return new YoutubeCollectionError("YouTube 데이터를 가져오지 못했습니다. 잠시 후 다시 시도해 주세요.", 502);
}

function mapChannel(item: YoutubeChannelItem): YoutubeChannel {
  return {
    id: item.id,
    title: item.snippet?.title ?? "Untitled channel",
    description: item.snippet?.description ?? "",
    publishedAt: item.snippet?.publishedAt ?? "",
    customUrl: item.snippet?.customUrl,
    thumbnailUrl: pickThumbnail(item.snippet?.thumbnails),
    subscriberCount: item.statistics?.hiddenSubscriberCount
      ? undefined
      : toNumber(item.statistics?.subscriberCount),
    viewCount: toNumber(item.statistics?.viewCount),
    videoCount: toNumber(item.statistics?.videoCount),
    country: item.snippet?.country,
    topics: item.topicDetails?.topicCategories?.map(readableTopic).slice(0, 5) ?? []
  };
}

function mapVideo(item: VideoItem): YoutubeVideo {
  return {
    id: item.id,
    title: item.snippet?.title ?? "Untitled video",
    publishedAt: item.snippet?.publishedAt ?? "",
    description: item.snippet?.description ?? "",
    thumbnailUrl: pickThumbnail(item.snippet?.thumbnails),
    viewCount: toNumber(item.statistics?.viewCount),
    likeCount: toNumber(item.statistics?.likeCount),
    commentCount: toNumber(item.statistics?.commentCount),
    duration: item.contentDetails?.duration
  };
}

function pickThumbnail(thumbnails?: Record<string, { url?: string }>): string | undefined {
  return thumbnails?.maxres?.url ?? thumbnails?.standard?.url ?? thumbnails?.high?.url ?? thumbnails?.medium?.url;
}

function toNumber(value?: string): number | undefined {
  if (value === undefined) {
    return undefined;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function readableTopic(topicUrl: string): string {
  const lastSegment = topicUrl.split("/").pop();
  return lastSegment ? decodeURIComponent(lastSegment).replaceAll("_", " ") : topicUrl;
}
