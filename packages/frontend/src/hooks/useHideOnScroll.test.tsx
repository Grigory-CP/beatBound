import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useHideOnScroll } from "./useHideOnScroll";

function scrollTo(y: number) {
  act(() => {
    Object.defineProperty(window, "scrollY", { value: y, configurable: true });
    window.dispatchEvent(new Event("scroll"));
  });
}

describe("useHideOnScroll", () => {
  it("hides when scrolling down past the bar and shows when scrolling up", () => {
    scrollTo(0);
    const { result } = renderHook(() => useHideOnScroll());
    expect(result.current).toBe(false);

    scrollTo(40);
    expect(result.current).toBe(false);
    scrollTo(300);
    expect(result.current).toBe(true);
    // A tiny wobble (3px) doesn't bring it back.
    scrollTo(297);
    expect(result.current).toBe(true);
    scrollTo(250);
    expect(result.current).toBe(false);
    scrollTo(600);
    expect(result.current).toBe(true);
    scrollTo(10);
    expect(result.current).toBe(false);
  });
});
