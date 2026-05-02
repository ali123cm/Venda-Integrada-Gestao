import { track } from "@vercel/analytics/server";
import type { Request } from "express";

/**
 * Vercel Web Analytics integration for server-side tracking.
 * 
 * Note: Vercel Web Analytics is primarily designed for frontend web pages.
 * This server-side integration is for tracking custom events from the API.
 * 
 * To track custom events from API endpoints:
 * ```typescript
 * import { trackEvent } from "./lib/analytics";
 * 
 * // In your route handler:
 * await trackEvent("api_call", {
 *   endpoint: "/api/products",
 *   method: "GET"
 * }, req);
 * ```
 */

/**
 * Track a custom event to Vercel Analytics
 * @param eventName - Name of the event to track
 * @param properties - Optional event properties (strings, numbers, booleans, null, undefined)
 * @param req - Optional Express request object to extract headers from
 */
export async function trackEvent(
  eventName: string,
  properties?: Record<string, string | number | boolean | null | undefined>,
  req?: Request,
): Promise<void> {
  // Only track in production to avoid polluting analytics data
  if (process.env.NODE_ENV !== "production") {
    return;
  }

  try {
    await track(eventName, properties, {
      headers: req?.headers,
    });
  } catch (error) {
    // Silently fail to avoid disrupting API responses
    console.error("Failed to track analytics event:", error);
  }
}
