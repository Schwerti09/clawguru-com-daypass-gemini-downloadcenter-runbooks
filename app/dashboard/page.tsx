import Link from "next/link";
import { cookies } from "next/headers";
import { Container } from "@/components/Container";
import { verifyAccessToken } from "@/lib/access-token";

export const dynamic = "force-dynamic";

function DownloadCard({
  title,
  desc,
  href,
}: {
  title: string;
  desc: string;
  href: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-800 bg-black/30 p-6">
      <div className="text-lg font-semibold">{title}</div>
      <p className="text-sm text-gray-300 mt-2">{desc}</p>
      <div className="mt-4">
        <a
          className="inline-flex items-center gap-2 rounded-xl bg-white text-black px-4 py-2 font-semibold hover:bg-gray-200"
          href={href}
        >
          Download
          <span aria-hidden>→</span>
        </a>
      </div>
    </div>
  );
}

export default async function DashboardPage() {
  const token = cookies().get("claw_access")?.value;
  const payload = token ? await verifyAccessToken(token) : null;

  if (!payload) {
    return (
      <Container className="py-16">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-semibold">Zugang erforderlich</h1>
          <p className="text-gray-300 mt-3">
            Du bist nicht eingeloggt – oder dein Daypass ist abgelaufen.
          </p>
          <div className="mt-6 flex gap-3">
            <Link
              href="/pricing"
              className="rounded-xl bg-white text-black px-4 py-2 font-semibold hover:bg-gray-200"
            >
              Daypass holen
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-gray-700 px-4 py-2 font-semibold text-white hover:bg-white/5"
            >
              Zur Startseite
            </Link>
          </div>
        </div>
      </Container>
    );
  }

  const expires = new Date(payload.expiresAt).toLocaleString("de-DE", {
    timeZone: "Europe/Berlin",
  });

  return (
    <Container className="py-16">
      <div className="max-w-5xl">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div>
            <h1 className="text-3xl font-semibold">Download Center</h1>
            <p className="text-gray-300 mt-3">
              Daypass aktiv. Zugriff gültig bis <span className="font-semibold">{expires}</span>.
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              href="/runbooks"
              className="rounded-xl border border-gray-700 px-4 py-2 font-semibold text-white hover:bg-white/5"
            >
              Runbooks
            </Link>
            <Link
              href="/score"
              className="rounded-xl border border-gray-700 px-4 py-2 font-semibold text-white hover:bg-white/5"
            >
              Score & Badge
            </Link>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mt-10">
          <DownloadCard
            title="Daypass Vault Pack (PDF)"
            desc="12 Seiten: Quickstart, 8 High-Impact Runbooks (Hetzner/DigitalOcean/AWS), Stripe Webhook Fixes, 502/ECONNRESET Triage, und Checklisten." 
            href="/api/download?key=daypass-pack"
          />
          <DownloadCard
            title="Daypass Toolkit (ZIP)"
            desc="Skripte + Snippets: UFW baseline, SSH hardening, Nginx Origin-Whitelist, Docker secrets, Stripe webhook test, Log-scan." 
            href="/api/download?key=daypass-toolkit"
          />
        </div>

        <div className="mt-10 rounded-2xl border border-gray-800 bg-black/30 p-6">
          <div className="text-lg font-semibold">Wie du ohne E-Mail auslieferst</div>
          <p className="text-sm text-gray-300 mt-2">
            Nach der Zahlung wird dein Zugriff als <span className="font-semibold">signiertes Token</span> (HttpOnly Cookie) gesetzt.
            Damit funktionieren Downloads sofort – ohne Resend/Mail.
          </p>
          <p className="text-sm text-gray-400 mt-3">
            Hinweis: Wenn du Cookies löschst, ist der Zugriff weg (Daypass = 24h). Für "Enterprise"-Recovery brauchst du später E-Mail oder einen Account.
          </p>
        </div>
      </div>
    </Container>
  );
}
