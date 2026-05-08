export type YoutubeChannel = {
  id: string;
  title: string;
  description: string;
  publishedAt: string;
  customUrl?: string;
  thumbnailUrl?: string;
  subscriberCount?: number;
  viewCount?: number;
  videoCount?: number;
  country?: string;
  topics: string[];
};

export type YoutubeVideo = {
  id: string;
  title: string;
  publishedAt: string;
  description: string;
  thumbnailUrl?: string;
  viewCount?: number;
  likeCount?: number;
  commentCount?: number;
  duration?: string;
};

export type CollectedChannelData = {
  channel: YoutubeChannel;
  recentVideos: YoutubeVideo[];
  collectedAt: string;
};
