import { describe, expect, it } from "vitest";
import { deletionInfo } from "./classDeletion";

describe("deletionInfo", () => {
  const now = new Date("2026-12-09T12:00:00Z");

  it("gives the delete date 30 days after archiving and the days left", () => {
    expect(deletionInfo("2026-12-01T12:00:00Z", now)).toEqual({
      date: "Dec 31, 2026",
      daysLeft: 22
    });
  });

  it("never counts below 0 days", () => {
    expect(deletionInfo("2026-10-01T12:00:00Z", now)?.daysLeft).toBe(0);
  });

  it("is null for a class that isn't archived or a bad time", () => {
    expect(deletionInfo(null, now)).toBeNull();
    expect(deletionInfo("not a date", now)).toBeNull();
  });
});
