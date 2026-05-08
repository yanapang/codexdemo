import type { ChannelAnalysis } from "@/types/analysis";
import type { CollectedChannelData, YoutubeVideo } from "@/types/youtube";

export const channelAnalysisJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "summary",
    "audience",
    "positioning",
    "contentPatterns",
    "opportunities",
    "risks",
    "nextActions"
  ],
  properties: {
    summary: {
      type: "string",
      description: "최근 채널 성과와 운영 방향을 2문장 이내로 요약합니다."
    },
    audience: {
      type: "string",
      description: "신규 시청자와 기존 시청자가 채널을 어떻게 받아들일지 설명합니다."
    },
    positioning: {
      type: "string",
      description: "채널의 주제, 톤, 대상 시청자, 차별화 지점을 정리합니다."
    },
    contentPatterns: {
      type: "array",
      description: "최근 영상 제목, 주제, 업로드 흐름, 반응 지표에서 반복되는 패턴입니다.",
      items: { type: "string" }
    },
    opportunities: {
      type: "array",
      description: "다음 성장에 도움이 될 실험 후보입니다.",
      items: { type: "string" }
    },
    risks: {
      type: "array",
      description: "성장을 막을 수 있는 콘텐츠, 포지셔닝, 운영상의 위험입니다.",
      items: { type: "string" }
    },
    nextActions: {
      type: "array",
      description: "우선순위가 높은 실행 작업입니다.",
      items: { type: "string" }
    }
  }
} as const;

type OpenAIResponse = {
  output_text?: string;
  output?: Array<{
    content?: Array<{
      type?: string;
      text?: string;
      refusal?: string;
    }>;
  }>;
  error?: {
    message?: string;
  };
};

export function buildChannelAnalysisPrompt(data: CollectedChannelData): string {
  const videoLines = data.recentVideos
    .map((video, index) => {
      const engagementRate = calculateEngagementRate(video);
      return `${index + 1}. ${video.title} | 조회 ${video.viewCount ?? "unknown"} | 좋아요 ${
        video.likeCount ?? "unknown"
      } | 댓글 ${video.commentCount ?? "unknown"} | 참여율 ${engagementRate} | 게시 ${video.publishedAt}`;
    })
    .join("\n");

  return [
    "다음 YouTube 공개 채널 데이터를 한국어 전략 리포트로 분석해 주세요.",
    "최근 12개 공개 영상만 근거로 삼고, 확인되지 않은 비공개 Studio 지표나 장기 추세를 추정하지 마세요.",
    "summary, audience, positioning은 간결한 문장으로 작성하세요.",
    "contentPatterns, opportunities, risks, nextActions 배열은 각각 3~5개 항목으로 작성하세요.",
    "각 배열 항목은 크리에이터가 바로 실행하거나 점검할 수 있게 구체적으로 작성하세요.",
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
        "You are a YouTube channel strategist. Write in Korean. Use only the provided public channel data and return the required structured analysis.",
      input: buildChannelAnalysisPrompt(data),
      text: {
        format: {
          type: "json_schema",
          name: "channel_analysis",
          description: "A Korean strategic analysis report for a public YouTube channel.",
          strict: true,
          schema: channelAnalysisJsonSchema
        }
      },
      store: false
    })
  });
  const payload = (await response.json()) as OpenAIResponse;

  if (!response.ok) {
    throw new Error(payload.error?.message ?? "OpenAI 분석 요청에 실패했습니다.");
  }

  const text = payload.output_text ?? extractOutputText(payload);
  if (!text) {
    throw new Error("OpenAI 분석 응답이 비어 있습니다.");
  }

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
  const refusal = payload.output
    ?.flatMap((item) => item.content ?? [])
    .map((content) => content.refusal)
    .find(Boolean);

  if (refusal) {
    throw new Error(`OpenAI 분석 요청이 거절되었습니다: ${refusal}`);
  }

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

function calculateEngagementRate(video: YoutubeVideo): string {
  if (!video.viewCount || video.viewCount <= 0) {
    return "unknown";
  }

  const reactions = (video.likeCount ?? 0) + (video.commentCount ?? 0);
  return `${((reactions / video.viewCount) * 100).toFixed(2)}%`;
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
