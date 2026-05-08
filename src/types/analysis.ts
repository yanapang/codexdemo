export type ChannelAnalysis = {
  summary: string;
  audience: string;
  positioning: string;
  contentPatterns: string[];
  opportunities: string[];
  risks: string[];
  nextActions: string[];
};

export type AnalyzeChannelResponse = {
  data: import("./youtube").CollectedChannelData;
  analysis: ChannelAnalysis;
  generatedBy: "openai" | "fallback";
};
