import { NextResponse } from "next/server";
import { analyzeChannelWithOpenAI } from "@/services/channel-analysis";
import { collectYoutubeChannelData, YoutubeCollectionError } from "@/services/youtube";
import type { AnalyzeChannelResponse } from "@/types/analysis";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { channelUrl?: unknown };
    if (typeof body.channelUrl !== "string" || body.channelUrl.trim() === "") {
      return NextResponse.json(
        { error: "YouTube 채널 URL 또는 @handle을 입력한 뒤 다시 시도해 주세요." },
        { status: 400 }
      );
    }

    const data = await collectYoutubeChannelData(body.channelUrl);
    const hasOpenAIKey = Boolean(process.env.OPENAI_API_KEY);
    const analysis = await analyzeChannelWithOpenAI(data);
    const response: AnalyzeChannelResponse = {
      data,
      analysis,
      generatedBy: hasOpenAIKey ? "openai" : "fallback"
    };

    return NextResponse.json(response);
  } catch (error) {
    if (error instanceof YoutubeCollectionError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }

    const message = error instanceof Error ? error.message : "분석 중 알 수 없는 오류가 발생했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
