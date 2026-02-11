import Link from "next/link";
import { Container } from "@/components/Container";

export const dynamic = "force-dynamic";

export default function SuccessPage({
  searchParams,
}: {
  searchParams: { session_id?: string };
}) {
  const sessionId = searchParams.session_id;

  return (
    <Container className="py-16">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight">Zahlung bestätigt ✅</h1>
        <p className="mt-3 text-gray-300">
          Dein <span className="font-medium text-white">Daypass (24h)</span> ist bezahlt. Aktivier jetzt deinen Zugang – dann bekommst du sofort den Download.
        </p>

        {!sessionId ? (
          <div className="mt-8 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5">
            <p className="text-rose-200">
              Kein <code className="px-1">session_id</code> gefunden. Wenn du gerade aus Stripe kommst, nutze bitte den "Zurück"-Button in Stripe oder
              öffne den Checkout-Link erneut.
            </p>
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-gray-800 bg-black/30 p-6">
            <h2 className="text-lg font-semibold">1) Zugang aktivieren</h2>
            <p className="mt-2 text-sm text-gray-300">
              Klick – wir verifizieren die Zahlung serverseitig und setzen einen sicheren Access-Token (Cookie). Kein E-Mail-Service nötig.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a
                className="inline-flex items-center justify-center rounded-xl bg-white px-4 py-2 text-sm font-medium text-black hover:bg-gray-100"
                href={`/api/auth/activate?session_id=${encodeURIComponent(sessionId)}`}
              >
                Zugang aktivieren →
              </a>
              <Link
                className="inline-flex items-center justify-center rounded-xl border border-gray-700 px-4 py-2 text-sm font-medium text-white hover:bg-white/5"
                href="/dashboard"
              >
                Zum Dashboard
              </Link>
            </div>

            <div className="mt-6 rounded-xl border border-gray-800 bg-black/40 p-4">
              <p className="text-sm text-gray-300">
                Enthalten im Daypass:
                <span className="block mt-2 text-gray-200">
                  • <strong>Daypass Vault Pack (PDF)</strong> – Quickstart + 10 Runbooks + Checklists
                  <br />• <strong>Daypass Toolkit (ZIP)</strong> – Snippets, Scripts, Nginx/SSH/Docker Vorlagen
                </span>
              </p>
            </div>
          </div>
        )}

        <p className="mt-10 text-xs text-gray-500">
          Hinweis: Der Zugang ist ein Daypass und läuft automatisch ab. Für längere Pläne aktivieren wir später Upgrade-Flows.
        </p>
      </div>
    </Container>
  );
}
