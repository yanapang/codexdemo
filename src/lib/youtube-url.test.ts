import { describe, expect, it } from "vitest";
import { parseYoutubeChannelInput } from "./youtube-url";

describe("parseYoutubeChannelInput", () => {
  it("extracts a direct channel id URL", () => {
    expect(parseYoutubeChannelInput("https://www.youtube.com/channel/UC_x5XG1OV2P6uZZ5FSM9Ttw")).toEqual({
      type: "channelId",
      value: "UC_x5XG1OV2P6uZZ5FSM9Ttw"
    });
  });

  it("normalizes a handle URL with the @ prefix", () => {
    expect(parseYoutubeChannelInput("https://youtube.com/@OpenAI/videos")).toEqual({
      type: "handle",
      value: "@OpenAI"
    });
  });

  it("treats plain @handle input as a handle", () => {
    expect(parseYoutubeChannelInput("@mkbhd")).toEqual({
      type: "handle",
      value: "@mkbhd"
    });
  });

  it("extracts legacy username URLs", () => {
    expect(parseYoutubeChannelInput("https://www.youtube.com/user/GoogleDevelopers")).toEqual({
      type: "username",
      value: "GoogleDevelopers"
    });
  });

  it("keeps plain text as a search fallback query", () => {
    expect(parseYoutubeChannelInput("OpenAI channel")).toEqual({
      type: "search",
      value: "OpenAI channel"
    });
  });

  it("supports mobile YouTube handle URLs", () => {
    expect(parseYoutubeChannelInput("https://m.youtube.com/@OpenAI")).toEqual({
      type: "handle",
      value: "@OpenAI"
    });
  });

  it("throws for non-youtube URLs", () => {
    expect(() => parseYoutubeChannelInput("https://example.com/@OpenAI")).toThrow("YouTube");
  });
});
