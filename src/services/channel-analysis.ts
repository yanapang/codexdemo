import type { ChannelAnalysis } from "@/types/analysis";
import type { CollectedChannelData, YoutubeVideo } from "@/types/youtube";

type OpenAIResponse = {
  output_text?: string;
  output?: Array<{
    content?: Array<{
      type?: string;
      text?: string;
    }>;
  }>;
  error?: {
    message?: string;
  };
};

export function buildChannelAnalysisPrompt(data: CollectedChannelData): string {
  const videoLines = data.recentVideos
    .map((video, index) => {
      return `${index + 1}. ${video.title} | 조회 ${video.viewCount ?? "unknown"} | 좋아요 ${
        video.likeCount ?? "unknown"
      } | 댓글 ${video.commentCount ?? "unknown"} | 게시 ${video.publishedAt}`;
    })
    .join("\n");

  return [
    "다음 YouTube 채널 데이터를 한국어로 분석해 주세요.",
    "출력은 JSON만 반환하고, summary/audience/positioning/contentPatterns/opportunities/risks/nextActions 키를 사용하세요.",
    "각 배열 항목은 실무자가 바로 실행할 수 있게 구체적으로 작성하세요.",
    "",
    `채널명: ${data.channel.title}`,
    `설명: ${data.channel.description}`,
    `구독자: ${data.channel.subscriberCount ?? "unknown"}`,
    `누적 조회수: ${data.channel.viewCount ?? "unknown"}`,
    `영상 수: ${data.channel.videoCount ?? "unknown"}`,
    `토픽: ${data.channel.topics.join(", ") || "unknown"}`,
    "",
    "최근 영상:",
    videoLines || "최근 영상 데이터 없음"
  ].join("\n");
}

export async function analyzeChannelWithOpenAI(data: CollectedChannelData): Promise<ChannelAnalysis> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return buildFallbackAnalysis(data);
  }

  const model = process.env.OPENAI_MODEL ?? "gpt-5.4-mini";
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      instructions:
        "You are a YouTube channel strategist. Return only valid JSON in Korean with concise, actionable insights.",
      input: buildChannelAnalysisPrompt(data)
    })
  });
  const payload = (await response.json()) as OpenAIResponse;

  if (!response.ok) {
    throw new Error(payload.error?.message ?? "OpenAI 분석 요청에 실패했습니다.");
  }

  const text = payload.output_text ?? extractOutputText(payload);
  return parseAnalysis(text);
}

export function buildFallbackAnalysis(data: CollectedChannelData): ChannelAnalysis {
  const averageViews = average(data.recentVideos.map((video) => video.viewCount));
  const topVideo = [...data.recentVideos].sort((a, b) => (b.viewCount ?? 0) - (a.viewCount ?? 0))[0];
  const uploadCadence = estimateUploadCadence(data.recentVideos);

  return {
    summary: `${data.channel.title} 채널은 ${data.channel.subscriberCount ?? "비공개"}명 규모의 채널이며 최근 ${
      data.recentVideos.length
    }개 영상 기준으로 콘텐츠 반응을 확인했습니다.`,
    audience: "채널 설명과 최근 영상 제목을 기준으로 기존 관심사를 가진 시청자에게 문제 해결형 콘텐츠를 제공하고 있습니다.",
    positioning: `${data.channel.topics[0] ?? "채널 주제"} 영역에서 일관된 시리즈와 명확한 썸네일 메시지를 강화하면 포지셔닝이 더 선명해집니다.`,
    contentPatterns: [
      `최근 영상 평균 조회수는 ${Math.round(averageViews).toLocaleString("ko-KR")}회입니다.`,
      topVideo ? `가장 강한 반응은 "${topVideo.title}"에서 확인됩니다.` : "최근 영상 데이터가 부족합니다.",
      `최근 업로드 간격은 ${uploadCadence}로 추정됩니다.`
    ],
    opportunities: [
      "상위 조회 영상의 제목 구조를 반복 가능한 시리즈 포맷으로 확장하세요.",
      "채널 설명 첫 문장에 대상 시청자와 제공 가치를 더 직접적으로 적으세요.",
      "최근 영상의 댓글 반응이 높은 주제를 다음 영상의 후속편으로 연결하세요."
    ],
    risks: [
      "최근 영상 수가 적거나 조회수 편차가 크면 단일 히트 영상에 해석이 과도하게 쏠릴 수 있습니다.",
      "구독자 수 대비 조회율이 낮은 영상은 제목과 썸네일의 약속이 불명확할 가능성이 있습니다."
    ],
    nextActions: [
      "최근 12개 영상의 제목을 문제, 결과, 대상 시청자 기준으로 다시 태깅하세요.",
      "가장 높은 조회수 영상 3개의 공통 후킹 문장을 다음 4주 콘텐츠 캘린더에 반영하세요.",
      "신규 방문자가 이해할 수 있도록 채널 설명과 고정 영상 구성을 정리하세요."
    ]
  };
}

function parseAnalysis(text: string): ChannelAnalysis {
  const parsed = JSON.parse(text) as Partial<ChannelAnalysis>;
  return {
    summary: requireString(parsed.summary, "summary"),
    audience: requireString(parsed.audience, "audience"),
    positioning: requireString(parsed.positioning, "positioning"),
    contentPatterns: requireStringArray(parsed.contentPatterns, "contentPatterns"),
    opportunities: requireStringArray(parsed.opportunities, "opportunities"),
    risks: requireStringArray(parsed.risks, "risks"),
    nextActions: requireStringArray(parsed.nextActions, "nextActions")
  };
}

function extractOutputText(payload: OpenAIResponse): string {
  return (
    payload.output
      ?.flatMap((item) => item.content ?? [])
      .map((content) => content.text)
      .filter(Boolean)
      .join("\n") ?? ""
  );
}

function requireString(value: unknown, key: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`OpenAI 응답에서 ${key} 값을 읽지 못했습니다.`);
  }

  return value;
}

function requireStringArray(value: unknown, key: string): string[] {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new Error(`OpenAI 응답에서 ${key} 배열을 읽지 못했습니다.`);
  }

  return value;
}

function average(values: Array<number | undefined>): number {
  const numbers = values.filter((value): value is number => typeof value === "number");
  if (numbers.length === 0) {
    return 0;
  }

  return numbers.reduce((sum, value) => sum + value, 0) / numbers.length;
}

function estimateUploadCadence(videos: YoutubeVideo[]): string {
  const timestamps = videos
    .map((video) => new Date(video.publishedAt).getTime())
    .filter((value) => Number.isFinite(value))
    .sort((a, b) => b - a);

  if (timestamps.length < 2) {
    return "판단하기 어려움";
  }

  const gaps = timestamps.slice(0, -1).map((time, index) => Math.abs(time - timestamps[index + 1]));
  const averageDays = average(gaps) / 86_400_000;
  return `${Math.max(1, Math.round(averageDays))}일 간격`;
}
