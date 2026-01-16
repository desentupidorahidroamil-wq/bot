/**
 * URL Checker utility for verifying URL status with retry logic
 */

interface CheckResult {
  status: "online" | "offline" | "error";
  statusCode?: number;
  responseTime?: number;
  errorMessage?: string;
}

/**
 * Check if a URL is online by making a HEAD request
 * Falls back to GET if HEAD fails
 */
export async function checkUrlStatus(url: string): Promise<CheckResult> {
  const startTime = Date.now();
  
  try {
    // Normalize URL
    let normalizedUrl = url.trim();
    if (!normalizedUrl.startsWith("http://") && !normalizedUrl.startsWith("https://")) {
      normalizedUrl = "https://" + normalizedUrl;
    }

    // Validate URL format
    try {
      new URL(normalizedUrl);
    } catch {
      return {
        status: "error",
        errorMessage: "Invalid URL format",
      };
    }

    // Try HEAD request first (faster)
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      
      const headResponse = await fetch(normalizedUrl, {
        method: "HEAD",
        redirect: "follow",
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);

      const responseTime = Date.now() - startTime;

      if (headResponse.ok || headResponse.status < 400) {
        return {
          status: "online",
          statusCode: headResponse.status,
          responseTime,
        };
      } else if (headResponse.status >= 400 && headResponse.status < 500) {
        // 4xx errors mean the server is online but the resource doesn't exist
        return {
          status: "online",
          statusCode: headResponse.status,
          responseTime,
        };
      } else {
        return {
          status: "offline",
          statusCode: headResponse.status,
          responseTime,
        };
      }
    } catch {
      // If HEAD fails, try GET
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      
      const getResponse = await fetch(normalizedUrl, {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);

      const responseTime = Date.now() - startTime;

      if (getResponse.ok || getResponse.status < 400) {
        return {
          status: "online",
          statusCode: getResponse.status,
          responseTime,
        };
      } else if (getResponse.status >= 400 && getResponse.status < 500) {
        return {
          status: "online",
          statusCode: getResponse.status,
          responseTime,
        };
      } else {
        return {
          status: "offline",
          statusCode: getResponse.status,
          responseTime,
        };
      }
    }
  } catch (error) {
    const responseTime = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : "Unknown error";

    // Network errors indicate the URL is offline
    if (
      errorMessage.includes("ECONNREFUSED") ||
      errorMessage.includes("ENOTFOUND") ||
      errorMessage.includes("ETIMEDOUT") ||
      errorMessage.includes("timeout")
    ) {
      return {
        status: "offline",
        responseTime,
        errorMessage,
      };
    }

    return {
      status: "error",
      responseTime,
      errorMessage,
    };
  }
}

/**
 * Check multiple URLs in parallel with concurrency limit
 */
export async function checkMultipleUrls(
  urls: string[],
  concurrency: number = 5
): Promise<Map<string, CheckResult>> {
  const results = new Map<string, CheckResult>();
  const queue = [...urls];
  const active: Promise<void>[] = [];

  const worker = async () => {
    while (queue.length > 0) {
      const url = queue.shift();
      if (!url) break;

      try {
        const result = await checkUrlStatus(url);
        results.set(url, result);
      } catch (error) {
        results.set(url, {
          status: "error",
          errorMessage: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }
  };

  // Start workers
  for (let i = 0; i < Math.min(concurrency, urls.length); i++) {
    active.push(worker());
  }

  await Promise.all(active);
  return results;
}
