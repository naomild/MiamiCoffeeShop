import { describe, expect, it } from "vitest";
import { renderMarkdown, speakableText } from "../src/lib/markdown.ts";

describe("renderMarkdown", () => {
  it("escapes HTML so agent output can't inject markup", () => {
    const html = renderMarkdown('<img src=x onerror="alert(1)"> **bold**');
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img");
    expect(html).toContain("<strong>bold</strong>");
  });
  it("only links http(s) URLs", () => {
    expect(renderMarkdown("[x](javascript:alert(1))")).not.toContain("href");
    expect(renderMarkdown("[FDA](https://www.fda.gov/)")).toContain('href="https://www.fda.gov/"');
  });
  it("renders lists, headings and code blocks", () => {
    const html = renderMarkdown("## Plan\n1. one\n2. two\n\n```ts\nconst a = 1 < 2;\n```");
    expect(html).toContain("<h4>Plan</h4>");
    expect(html).toContain("<ol><li>one</li><li>two</li></ol>");
    expect(html).toContain("const a = 1 &lt; 2;");
  });
  it("makes speakable text without symbols or code", () => {
    expect(speakableText("**Hi** `x` ```js\ncode\n```")).toBe("Hi x (code omitted)");
  });
});
