import type { CollectedChannelData } from "./youtube";

export type ChannelAnalysis = {
  summary: string;
  audience: string;
  positioning: string;
  contentPatterns: string[];
  opportunities: string[];
  risks: string[];
  nextActions: string[];
};

export type AnalyzeChannelSuccessResponse = {
  data: CollectedChannelData;
  analysis: ChannelAnalysis;
  generatedBy: "openai" | "fallback";
};

export type AnalyzeChannelErrorResponse = {
  error: string;
};

export type AnalyzeChannelResponse = AnalyzeChannelSuccessResponse;

export type AnalyzeChannelApiResponse = AnalyzeChannelSuccessResponse | AnalyzeChannelErrorResponse;
