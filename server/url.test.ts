import { describe, expect, it, vi } from "vitest";
import { checkUrlStatus, checkMultipleUrls } from "./urlChecker";

describe("URL Checker", () => {
  describe("checkUrlStatus", () => {
    it("should detect online URLs", async () => {
      // Mock fetch for successful response
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          status: 200,
        } as Response)
      );

      const result = await checkUrlStatus("https://example.com");
      expect(result.status).toBe("online");
      expect(result.statusCode).toBe(200);
    });

    it("should handle invalid URL format", async () => {
      const result = await checkUrlStatus("not a valid url");
      expect(result.status).toBe("error");
      expect(result.errorMessage).toContain("Invalid URL format");
    });

    it("should normalize URLs without protocol", async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          status: 200,
        } as Response)
      );

      await checkUrlStatus("example.com");
      expect(global.fetch).toHaveBeenCalled();
      const callArg = (global.fetch as any).mock.calls[0][0];
      expect(callArg).toContain("https://");
    });

    it("should treat 4xx errors as online (resource not found)", async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 404,
        } as Response)
      );

      const result = await checkUrlStatus("https://example.com/notfound");
      expect(result.status).toBe("online");
      expect(result.statusCode).toBe(404);
    });

    it("should treat 5xx errors as offline", async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 500,
        } as Response)
      );

      const result = await checkUrlStatus("https://example.com");
      expect(result.status).toBe("offline");
      expect(result.statusCode).toBe(500);
    });

    it("should handle network errors as offline", async () => {
      global.fetch = vi.fn(() =>
        Promise.reject(new Error("ECONNREFUSED"))
      );

      const result = await checkUrlStatus("https://example.com");
      expect(result.status).toBe("offline");
      expect(result.errorMessage).toContain("ECONNREFUSED");
    });

    it("should measure response time", async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          status: 200,
        } as Response)
      );

      const result = await checkUrlStatus("https://example.com");
      expect(result.responseTime).toBeDefined();
      expect(result.responseTime).toBeGreaterThanOrEqual(0);
    });
  });

  describe("checkMultipleUrls", () => {
    it("should check multiple URLs in parallel", async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          status: 200,
        } as Response)
      );

      const urls = [
        "https://example1.com",
        "https://example2.com",
        "https://example3.com",
      ];

      const results = await checkMultipleUrls(urls, 2);
      expect(results.size).toBe(3);
      expect(Array.from(results.values()).every(r => r.status === "online")).toBe(true);
    });

    it("should respect concurrency limit", async () => {
      let maxConcurrent = 0;
      let currentConcurrent = 0;

      global.fetch = vi.fn(async () => {
        currentConcurrent++;
        maxConcurrent = Math.max(maxConcurrent, currentConcurrent);
        await new Promise(resolve => setTimeout(resolve, 10));
        currentConcurrent--;
        return {
          ok: true,
          status: 200,
        } as Response;
      });

      const urls = Array.from({ length: 10 }, (_, i) => `https://example${i}.com`);
      await checkMultipleUrls(urls, 3);

      expect(maxConcurrent).toBeLessThanOrEqual(3);
    });

    it("should handle empty URL list", async () => {
      const results = await checkMultipleUrls([], 5);
      expect(results.size).toBe(0);
    });
  });
});
