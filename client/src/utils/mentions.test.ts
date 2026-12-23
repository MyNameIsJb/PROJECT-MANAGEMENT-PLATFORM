import { describe, expect, it } from "vitest";
import { findMentionQuery, splitMentions } from "./mentions";

describe("findMentionQuery", () => {
  it("finds a mention being typed at the caret", () => {
    expect(findMentionQuery("hey @Jo", 7)).toEqual({ query: "Jo", start: 4 });
    expect(findMentionQuery("@", 1)).toEqual({ query: "", start: 0 });
  });

  it("ignores emails and text after the caret", () => {
    expect(findMentionQuery("mail me at a@b.com", 19)).toBeNull();
    expect(findMentionQuery("@Bob done", 4)).toEqual({
      query: "Bob",
      start: 0,
    });
  });
});

describe("splitMentions", () => {
  it("highlights exact member names, longest first", () => {
    const parts = splitMentions("hi @John Mark Robles and @John!", [
      "John",
      "John Mark Robles",
    ]);
    expect(parts.filter((p) => p.mention).map((p) => p.text)).toEqual([
      "@John Mark Robles",
      "@John",
    ]);
  });

  it("leaves non-members plain", () => {
    expect(splitMentions("hi @Stranger", ["Bob"])).toEqual([
      { text: "hi @Stranger", mention: false },
    ]);
  });
});
