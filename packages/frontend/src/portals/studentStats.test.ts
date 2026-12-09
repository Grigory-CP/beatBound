import { describe, expect, it } from "vitest";
import { accuracyLabel, lastPlayedLabel } from "./studentStats";

describe("lastPlayedLabel", () => {
  const now = new Date(2026, 11, 9, 15, 0);

  it("says Today, Yesterday or how many days ago", () => {
    expect(
      lastPlayedLabel(new Date(2026, 11, 9, 8, 0).toISOString(), now)
    ).toBe("Today");
    expect(
      lastPlayedLabel(new Date(2026, 11, 8, 23, 0).toISOString(), now)
    ).toBe("Yesterday");
    expect(
      lastPlayedLabel(new Date(2026, 11, 2, 9, 0).toISOString(), now)
    ).toBe("7 days ago");
  });

  it("says Never without a time", () => {
    expect(lastPlayedLabel(null, now)).toBe("Never");
    expect(lastPlayedLabel("nope", now)).toBe("Never");
  });
});

describe("accuracyLabel", () => {
  it("rounds to a percent, or shows a dash when not played", () => {
    expect(accuracyLabel(81.6)).toBe("82%");
    expect(accuracyLabel(null)).toBe("–");
  });
});
