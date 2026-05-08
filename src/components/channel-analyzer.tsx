"use client";

import { FormEvent, ReactNode, useState } from "react";
import Image from "next/image";
import { formatCompactNumber, formatDate } from "@/lib/format";
import type { AnalyzeChannelApiResponse, AnalyzeChannelResponse } from "@/types/analysis";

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
      const payload = (await response.json()) as AnalyzeChannelApiResponse;

      if (!response.ok) {
        throw new Error("error" in payload ? payload.error : "분석 요청에 실패했습니다.");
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
          <span className="status-chip">공개 데이터 분석</span>
        </div>
      </header>

      <main className="main">
        <section className="intro">
          <div className="intro-copy">
            <h1>채널 성장 리포트</h1>
            <p>
              최근 공개 영상의 반응 신호를 기준으로 포지셔닝, 콘텐츠 패턴, 다음 액션을 정리합니다.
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

        {isLoading ? (
          <section className="loading" aria-live="polite">
            <strong>분석을 준비하고 있습니다.</strong>
            <span>채널과 최근 공개 영상을 수집한 뒤 전략 리포트를 생성합니다.</span>
          </section>
        ) : null}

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
      <div className="result-heading">
        <div>
          <span className="eyebrow">채널 개요</span>
          <h2>{channel.title}</h2>
        </div>
        <span className="badge">{result.generatedBy === "openai" ? "AI 분석" : "개발용 기본 분석"}</span>
      </div>

      <div className="overview" aria-label="핵심 지표">
        <article className="profile">
          {channel.thumbnailUrl ? (
            <Image src={channel.thumbnailUrl} alt={`${channel.title} 썸네일`} width={74} height={74} />
          ) : null}
          <div>
            <h3>{channel.title}</h3>
            <p>{channel.description || "채널 설명이 없습니다."}</p>
          </div>
        </article>
        <Metric label="구독자" value={formatCompactNumber(channel.subscriberCount)} />
        <Metric label="누적 조회수" value={formatCompactNumber(channel.viewCount)} />
        <Metric label="영상 수" value={formatCompactNumber(channel.videoCount)} />
      </div>

      <div className="grid">
        <TextSection title="AI 요약">{analysis.summary}</TextSection>
        <TextSection title="시청자 관점">{analysis.audience}</TextSection>
        <TextSection title="포지셔닝">{analysis.positioning}</TextSection>
        <ListSection title="콘텐츠 패턴" items={analysis.contentPatterns} />
        <ListSection title="성장 기회" items={analysis.opportunities} itemClassName="opportunity" />
        <ListSection title="리스크" items={analysis.risks} itemClassName="risk" />
      </div>

      <ListSection title="다음 액션" items={analysis.nextActions} itemClassName="opportunity" />

      {recentVideos.length > 0 ? (
        <section className="video-section">
          <h2>최근 영상</h2>
          <div className="videos">
            {recentVideos.map((video) => (
              <article className="video" key={video.id}>
                {video.thumbnailUrl ? (
                  <Image src={video.thumbnailUrl} alt={`${video.title} 썸네일`} width={320} height={180} />
                ) : null}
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
  children: ReactNode;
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
