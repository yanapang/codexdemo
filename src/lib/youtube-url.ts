export type YoutubeChannelLookup =
  | { type: "channelId"; value: string }
  | { type: "handle"; value: string }
  | { type: "username"; value: string }
  | { type: "search"; value: string };

const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com"]);

export function parseYoutubeChannelInput(input: string): YoutubeChannelLookup {
  const raw = input.trim();

  if (!raw) {
    throw new Error("YouTube 채널 URL 또는 핸들을 입력해 주세요.");
  }

  if (raw.startsWith("@")) {
    return { type: "handle", value: normalizeHandle(raw) };
  }

  if (/^UC[\w-]{10,}$/.test(raw)) {
    return { type: "channelId", value: raw };
  }

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { type: "search", value: raw };
  }

  const host = url.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) {
    throw new Error("YouTube 채널 URL만 분석할 수 있습니다.");
  }

  const segments = url.pathname.split("/").filter(Boolean);
  const [kind, value] = segments;

  if (!kind) {
    throw new Error("채널을 식별할 수 있는 YouTube URL을 입력해 주세요.");
  }

  if (kind === "channel" && value) {
    return { type: "channelId", value };
  }

  if (kind.startsWith("@")) {
    return { type: "handle", value: normalizeHandle(kind) };
  }

  if (kind === "user" && value) {
    return { type: "username", value };
  }

  if ((kind === "c" || kind === "custom") && value) {
    return { type: "search", value };
  }

  throw new Error("지원하지 않는 YouTube URL 형식입니다. /channel, /@handle, /user URL을 사용해 주세요.");
}

function normalizeHandle(value: string): string {
  const handle = value.split("/")[0].trim();
  return handle.startsWith("@") ? handle : `@${handle}`;
}
