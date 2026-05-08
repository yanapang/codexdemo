import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe(".env.example", () => {
  it("documents the server-side API environment variables", () => {
    const envExample = readFileSync(join(process.cwd(), ".env.example"), "utf8");

    expect(envExample).toContain("YOUTUBE_API_KEY=");
    expect(envExample).toContain("OPENAI_API_KEY=");
    expect(envExample).toContain("OPENAI_MODEL=");
  });
});
