import { parseYoutubeChannelInput } from "@/lib/youtube-url";
import type { CollectedChannelData, YoutubeChannel, YoutubeVideo } from "@/types/youtube";

type YoutubeListResponse<T> = {
  items?: T[];
  error?: {
    message?: string;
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
    throw new Error("YOUTUBE_API_KEY 환경 변수가 필요합니다.");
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
    throw new Error("해당 YouTube 채널을 찾지 못했습니다.");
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
    throw new Error("검색 결과에서 채널 ID를 찾지 못했습니다.");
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
    throw new Error(payload.error?.message ?? "YouTube API 요청에 실패했습니다.");
  }

  return payload;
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
