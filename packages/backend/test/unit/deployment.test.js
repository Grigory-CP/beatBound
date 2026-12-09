import { readFileSync } from "node:fs";
import { URL } from "node:url";
import { describe, expect, it } from "vitest";
import { parseFrontendOrigins } from "../../src/app.js";
import { sessionCookieOptions } from "../../src/routes/auth.routes.js";

describe("deployment settings", () => {
  it("uses localhost when no frontend origin is configured", () => {
    expect(parseFrontendOrigins("")).toEqual(["http://localhost:3000"]);
  });

  it("accepts one frontend origin", () => {
    expect(parseFrontendOrigins("https://beatbound.example")).toEqual([
      "https://beatbound.example"
    ]);
  });

  it("parses a comma-separated frontend origin list", () => {
    expect(
      parseFrontendOrigins(
        " https://beatbound.example, http://localhost:3000,  "
      )
    ).toEqual(["https://beatbound.example", "http://localhost:3000"]);
  });

  it("uses cross-site secure cookies in production", () => {
    expect(sessionCookieOptions("production")).toEqual({
      httpOnly: true,
      sameSite: "none",
      secure: true,
      path: "/"
    });
  });

  it("uses same-site cookies during local development", () => {
    expect(sessionCookieOptions("development")).toEqual({
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      path: "/"
    });
  });

  // The frontend must reach the API through its own address: a backend on
  // another *.vercel.app site is cross-site (vercel.app is a public suffix),
  // and private windows, Safari and phones drop its login cookies.
  it("routes /api through the frontend's own Vercel address, before the app fallback", () => {
    const config = JSON.parse(
      readFileSync(
        new URL("../../../frontend/vercel.json", import.meta.url),
        "utf8"
      )
    );
    const [api, fallback] = config.rewrites;
    expect(api).toEqual({
      source: "/api/:path*",
      destination: "https://beat-bound-h4vl.vercel.app/api/:path*"
    });
    expect(fallback).toEqual({ source: "/(.*)", destination: "/index.html" });
  });
});
