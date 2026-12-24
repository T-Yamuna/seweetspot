import { describe, expect, it, vi, afterEach } from "vitest";
import { bakeryContact, PLACEHOLDER_CONTACT } from "@/config/contact";
import { ApiError, checkBackendHealth, getApiBaseUrl } from "@/lib/api";

describe("Bakery contact config", () => {
  it("uses configurable placeholders until real contact details are provided", () => {
    expect(bakeryContact.email).toBe(PLACEHOLDER_CONTACT);
    expect(bakeryContact.phone).toBe(PLACEHOLDER_CONTACT);
    expect(bakeryContact.address).toBe(PLACEHOLDER_CONTACT);
  });
});

describe("API client", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("resolves default API base URL without trailing slash", () => {
    expect(getApiBaseUrl()).toMatch(/^https?:\/\/.+/);
    expect(getApiBaseUrl().endsWith("/")).toBe(false);
  });

  it("fetches backend health status", async () => {
    const mockPayload = {
      status: "ok",
      service: "SweetSpot Bakery API",
      environment: "test",
      timestamp: "2026-12-24T00:00:00.000Z",
      uptimeSeconds: 1,
    };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(mockPayload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const result = await checkBackendHealth();
    expect(result.status).toBe("ok");
    expect(fetchSpy).toHaveBeenCalledWith(
      `${getApiBaseUrl()}/api/health`,
      expect.objectContaining({ headers: expect.any(Headers) }),
    );
  });

  it("throws ApiError on failed response", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "Service unavailable" }), {
        status: 503,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await expect(checkBackendHealth()).rejects.toThrow(ApiError);
  });
});
