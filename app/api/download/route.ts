import { NextRequest, NextResponse } from "next/server";
import { verifyAccessToken } from "@/lib/access-token";
import { stripe } from "@/lib/stripe";
import fs from "fs";
import path from "path";

const FILES: Record<string, { filename: string; label: string }> = {
  // New daypass assets
  "daypass-pack": { filename: "daypass-pack.pdf", label: "Daypass Vault Pack (PDF)" },
  "daypass-toolkit": { filename: "daypass-toolkit.zip", label: "Daypass Toolkit (ZIP)" },

  // Backwards compat / legacy keys (kept to avoid breaking older links)
  "sprint-pack": { filename: "sprint-pack.pdf", label: "Sprint Pack (PDF)" },
  "incident-kit": { filename: "incident-kit.zip", label: "Incident Kit (ZIP)" },
  onboarding: { filename: "onboarding.pdf", label: "Onboarding (PDF)" },
};

function filePathForKey(key: string): string | null {
  const entry = FILES[key];
  if (!entry) return null;
  // Files are bundled with the function build output; this path works on Netlify.
  return path.join(process.cwd(), "private_downloads", entry.filename);
}

export async function GET(req: NextRequest) {
  const key = req.nextUrl.searchParams.get("key") ?? "";
  const filePath = filePathForKey(key);
  if (!filePath) {
    return NextResponse.json({ ok: false, error: "unknown_key" }, { status: 404 });
  }

  // 1) Cookie-based access (preferred)
  const accessToken = req.cookies.get("claw_access")?.value;
  if (accessToken) {
    const payload = await verifyAccessToken(accessToken);
    if (payload && payload.expiresAt > Date.now()) {
      return streamFile(filePath, FILES[key]?.label ?? key);
    }
  }

  // 2) Fallback: verify via Stripe session id (success page links)
  const sessionId = req.nextUrl.searchParams.get("session_id");
  if (sessionId) {
    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      const paid = session.payment_status === "paid";
      if (paid) {
        return streamFile(filePath, FILES[key]?.label ?? key);
      }
    } catch {
      // ignore
    }
  }

  return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
}

function streamFile(filePath: string, label: string) {
  if (!fs.existsSync(filePath)) {
    return NextResponse.json(
      { ok: false, error: "file_missing", hint: `Missing ${path.basename(filePath)} in private_downloads/` },
      { status: 500 },
    );
  }

  const data = fs.readFileSync(filePath);
  const filename = path.basename(filePath);
  const isPdf = filename.toLowerCase().endsWith(".pdf");

  return new NextResponse(data, {
    status: 200,
    headers: {
      "Content-Type": isPdf ? "application/pdf" : "application/zip",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "X-ClawGuru-File": label,
      "Cache-Control": "no-store",
    },
  });
}
