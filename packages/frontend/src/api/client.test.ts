import { afterEach, describe, expect, it, vi } from "vitest";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

async function loadClient(apiBase: string) {
  vi.stubEnv("VITE_API_URL", apiBase);
  vi.resetModules();
  return import("./client");
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("API base URL", () => {
  it("uses the configured backend URL in production", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);
    const { apiFetch } = await loadClient("https://beatbound-api.example");

    await apiFetch("/api/health");

    expect(fetchMock).toHaveBeenCalledWith(
      "https://beatbound-api.example/api/health",
      expect.objectContaining({ credentials: "include" })
    );
  });

  it("keeps relative API paths for the local Vite proxy", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);
    const { apiFetch } = await loadClient("");

    await apiFetch("/api/health");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/health",
      expect.objectContaining({ credentials: "include" })
    );
  });

  it("uses the configured backend URL when refreshing a session", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ error: "unauthorized" }, 401))
      .mockResolvedValueOnce(jsonResponse({ ok: true }))
      .mockResolvedValueOnce(jsonResponse({ levels: [] }));
    vi.stubGlobal("fetch", fetchMock);
    const { apiFetch } = await loadClient("https://beatbound-api.example/");

    await apiFetch("/api/levels");

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "https://beatbound-api.example/api/levels",
      "https://beatbound-api.example/api/auth/refresh",
      "https://beatbound-api.example/api/levels"
    ]);
  });
});
