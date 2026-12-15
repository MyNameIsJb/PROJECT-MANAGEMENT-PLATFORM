import { describe, expect, it } from "vitest";
import { labelColor } from "./labels";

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
