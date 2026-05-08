"use client";

import { FormEvent, useState } from "react";
import { formatCompactNumber, formatDate } from "@/lib/format";
import type { AnalyzeChannelResponse } from "@/types/analysis";

export default function ChannelAnalyzer() {
  const [channelUrl, setChannelUrl] = useState("");
  const [result, setResult] = useState<AnalyzeChannelResponse | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channelUrl })
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "분석 요청에 실패했습니다.");
      }

      setResult(payload as AnalyzeChannelResponse);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "분석 요청에 실패했습니다.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <span className="brand-mark">▶</span>
            <span>YouTube Channel Insight</span>
          </div>
          <span className="status-chip">YouTube Data API + OpenAI Responses API</span>
        </div>
      </header>

      <main className="main">
        <section className="intro">
          <div className="intro-copy">
            <h1>채널 URL 하나로 성장 신호를 읽습니다.</h1>
            <p>
              채널 기본 정보와 최근 업로드 성과를 수집한 뒤, 콘텐츠 포지셔닝과 다음 액션을 한국어로 정리합니다.
            </p>
          </div>

          <form className="input-panel" onSubmit={handleSubmit}>
            <label htmlFor="channel-url">YouTube 채널 URL 또는 핸들</label>
            <div className="input-row">
              <input
                id="channel-url"
                value={channelUrl}
                onChange={(event) => setChannelUrl(event.target.value)}
                placeholder="https://www.youtube.com/@OpenAI"
                required
              />
              <button type="submit" disabled={isLoading}>
                {isLoading ? "분석 중" : "분석"}
              </button>
            </div>
            <p className="hint">/channel/UC..., /@handle, /user/... 형식을 지원합니다.</p>
            {error ? <div className="error">{error}</div> : null}
          </form>
        </section>

        {result ? <AnalysisResult result={result} /> : null}
      </main>
    </div>
  );
}

function AnalysisResult({ result }: { result: AnalyzeChannelResponse }) {
  const { channel, recentVideos } = result.data;
  const { analysis } = result;

  return (
    <section className="results">
      <div className="overview">
        <article className="profile">
          {channel.thumbnailUrl ? <img src={channel.thumbnailUrl} alt="" /> : null}
          <div>
            <h2>{channel.title}</h2>
            <p>{channel.description || "채널 설명이 없습니다."}</p>
          </div>
        </article>
        <Metric label="구독자" value={formatCompactNumber(channel.subscriberCount)} />
        <Metric label="누적 조회수" value={formatCompactNumber(channel.viewCount)} />
        <Metric label="영상 수" value={formatCompactNumber(channel.videoCount)} />
      </div>

      <div className="grid">
        <TextSection title="요약" badge={result.generatedBy === "openai" ? "AI 분석" : "기본 분석"}>
          {analysis.summary}
        </TextSection>
        <TextSection title="시청자 관점">{analysis.audience}</TextSection>
        <TextSection title="포지셔닝">{analysis.positioning}</TextSection>
        <ListSection title="콘텐츠 패턴" items={analysis.contentPatterns} />
        <ListSection title="기회" items={analysis.opportunities} itemClassName="opportunity" />
        <ListSection title="리스크" items={analysis.risks} itemClassName="risk" />
      </div>

      <ListSection title="다음 액션" items={analysis.nextActions} itemClassName="opportunity" />

      {recentVideos.length > 0 ? (
        <section>
          <h2>최근 영상</h2>
          <div className="videos">
            {recentVideos.slice(0, 6).map((video) => (
              <article className="video" key={video.id}>
                {video.thumbnailUrl ? <img src={video.thumbnailUrl} alt="" /> : null}
                <div>
                  <h3>{video.title}</h3>
                  <p>
                    조회 {formatCompactNumber(video.viewCount)} · {formatDate(video.publishedAt)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <article className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function TextSection({
  title,
  badge,
  children
}: {
  title: string;
  badge?: string;
  children: React.ReactNode;
}) {
  return (
    <article className="section">
      {badge ? <span className="badge">{badge}</span> : null}
      <h2>{title}</h2>
      <p>{children}</p>
    </article>
  );
}

function ListSection({
  title,
  items,
  itemClassName
}: {
  title: string;
  items: string[];
  itemClassName?: string;
}) {
  return (
    <article className="section">
      <h2>{title}</h2>
      <ul>
        {items.map((item) => (
          <li className={itemClassName} key={item}>
            {item}
          </li>
        ))}
      </ul>
    </article>
  );
}
