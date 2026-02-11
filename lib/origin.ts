import type { NextRequest } from "next/server"

/**
 * Resolve the public site origin safely.
 *
 * This is used for absolute URLs in Stripe Checkout success/cancel redirects.
 * We keep it server-only and avoid serializing secrets into HTML.
 */
export function getOrigin(req?: NextRequest): string {
  // Prefer explicit env (recommended in production).
  // NEXT_PUBLIC_SITE_URL is fine here because it's not secret.
  const env = (process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || "").trim()
  if (env) return env.replace(/\/+$/, "")

  // Fallback: infer from request headers (works behind proxies).
  if (req) {
    const proto = (req.headers.get("x-forwarded-proto") || "https").split(",")[0].trim()
    const host =
      (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").split(",")[0].trim()
    if (host) return `${proto}://${host}`.replace(/\/+$/, "")
  }

  // Last resort for local dev.
  return "http://localhost:3000"
}
