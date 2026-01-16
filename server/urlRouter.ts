import { z } from "zod";
import { protectedProcedure, router } from "./_core/trpc";
import {
  getUserUrls,
  getUrlById,
  createUrl,
  updateUrlStatus,
  deleteUrl,
  addCheckHistory,
  getUrlCheckHistory,
} from "./db";
import { checkUrlStatus, checkMultipleUrls } from "./urlChecker";

export const urlRouter = router({
  // Get all URLs for the current user
  list: protectedProcedure.query(async ({ ctx }) => {
    return getUserUrls(ctx.user.id);
  }),

  // Get a specific URL with its details
  get: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input, ctx }) => {
      const url = await getUrlById(input.id);
      if (!url || url.userId !== ctx.user.id) {
        throw new Error("URL not found");
      }
      return url;
    }),

  // Add a new URL to monitor
  add: protectedProcedure
    .input(z.object({ url: z.string().url("Invalid URL format").min(1) }))
    .mutation(async ({ input, ctx }) => {
      const url = await createUrl(ctx.user.id, input.url);
      
      // Immediately check the URL status
      const checkResult = await checkUrlStatus(input.url);
      await updateUrlStatus(url.insertId, checkResult.status as any, checkResult.statusCode);
      await addCheckHistory(
        url.insertId,
        checkResult.status as any,
        checkResult.statusCode,
        checkResult.responseTime,
        checkResult.errorMessage
      );

      return {
        id: url.insertId,
        url: input.url,
        status: checkResult.status,
        statusCode: checkResult.statusCode,
        lastCheckedAt: new Date(),
      };
    }),

  // Remove a URL from monitoring
  remove: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const url = await getUrlById(input.id);
      if (!url || url.userId !== ctx.user.id) {
        throw new Error("URL not found");
      }
      await deleteUrl(input.id);
      return { success: true };
    }),

  // Check a single URL status
  check: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const url = await getUrlById(input.id);
      if (!url || url.userId !== ctx.user.id) {
        throw new Error("URL not found");
      }

      const checkResult = await checkUrlStatus(url.url);
      await updateUrlStatus(input.id, checkResult.status as any, checkResult.statusCode);
      await addCheckHistory(
        input.id,
        checkResult.status as any,
        checkResult.statusCode,
        checkResult.responseTime,
        checkResult.errorMessage
      );

      return {
        id: input.id,
        status: checkResult.status,
        statusCode: checkResult.statusCode,
        responseTime: checkResult.responseTime,
        lastCheckedAt: new Date(),
      };
    }),

  // Check all URLs for the current user
  checkAll: protectedProcedure.mutation(async ({ ctx }) => {
    const urls = await getUserUrls(ctx.user.id);
    
    if (urls.length === 0) {
      return { results: [] };
    }

    const urlMap = new Map(urls.map(u => [u.url, u.id]));
    const results = await checkMultipleUrls(
      urls.map(u => u.url),
      5 // concurrency limit
    );

    const checkResults = [];

    for (const [urlStr, result] of Array.from(results.entries())) {
      const urlId = urlMap.get(urlStr);
      if (urlId) {
        await updateUrlStatus(urlId, result.status as any, result.statusCode);
        await addCheckHistory(
          urlId,
          result.status as any,
          result.statusCode,
          result.responseTime,
          result.errorMessage
        );

        checkResults.push({
          id: urlId,
          url: urlStr,
          status: result.status,
          statusCode: result.statusCode,
          responseTime: result.responseTime,
        });
      }
    }

    return { results: checkResults };
  }),

  // Get check history for a URL
  history: protectedProcedure
    .input(z.object({ id: z.number(), limit: z.number().default(50) }))
    .query(async ({ input, ctx }) => {
      const url = await getUrlById(input.id);
      if (!url || url.userId !== ctx.user.id) {
        throw new Error("URL not found");
      }
      return getUrlCheckHistory(input.id, input.limit);
    }),
});
