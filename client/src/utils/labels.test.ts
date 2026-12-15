import { describe, expect, it } from "vitest";
import { labelColor, parseLabels } from "./labels";

describe("labelColor", () => {
  it("is deterministic for the same label", () => {
    expect(labelColor("bug")).toBe(labelColor("bug"));
  });

  it("returns a full Tailwind class string", () => {
    expect(labelColor("feature")).toMatch(/^border-\w+-500\/40 /);
  });

  it("gives different labels colors from the palette", () => {
    const colors = new Set(
      ["bug", "feature", "docs", "urgent", "backend", "frontend"].map(
        labelColor,
      ),
    );
    expect(colors.size).toBeGreaterThan(1);
  });
});

describe("parseLabels", () => {
  it("splits, trims, lowercases, and dedupes", () => {
    expect(parseLabels(" Bug, backend ,BUG,, urgent ")).toEqual([
      "bug",
      "backend",
      "urgent",
    ]);
  });

  it("returns an empty array for empty input", () => {
    expect(parseLabels("")).toEqual([]);
    expect(parseLabels(" , , ")).toEqual([]);
  });
});
