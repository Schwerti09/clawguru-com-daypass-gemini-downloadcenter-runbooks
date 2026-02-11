import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/Container";
import { Badge } from "@/components/ui/badge";
import { getRunbookBySlug, RUNBOOKS } from "@/lib/pseo";
import { buildRunbookDoc } from "@/lib/runbook-doc";

export async function generateStaticParams() {
  // Pre-render a small set for ultra-fast first impressions.
  return RUNBOOKS.slice(0, 20).map((r) => ({ slug: r.slug }));
}

export default function RunbookPage({ params }: { params: { slug: string } }) {
  const runbook = getRunbookBySlug(params.slug);
  if (!runbook) return notFound();

  const doc = buildRunbookDoc(runbook);

  return (
    <main className="py-10">
      <Container>
        <div className="mb-8">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">
                {doc.title}
              </h1>
              <p className="mt-2 text-gray-300 max-w-3xl">{doc.lead}</p>
            </div>
            <Link
              href="/runbooks"
              className="text-sm text-gray-300 hover:text-white underline underline-offset-4"
            >
              ← Alle Runbooks
            </Link>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {runbook.tags.map((t) => (
              <Link key={t} href={`/tag/${encodeURIComponent(t)}`}>
                <Badge variant="secondary" className="bg-white/10 text-white">
                  {t}
                </Badge>
              </Link>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
          <section className="rounded-2xl border border-gray-800 bg-black/30 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-800">
              <h2 className="font-medium">Quick Triage</h2>
              <p className="text-sm text-gray-400 mt-1">
                Erst Diagnose, dann Aktion. Keine Zauberei — nur sauberer Ops.
              </p>
            </div>
            <div className="p-6">
              <ul className="list-disc pl-5 space-y-2 text-sm text-gray-200">
                {doc.quickTriage.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>

              <h3 className="mt-8 font-medium">Fix Steps</h3>
              <ol className="mt-3 list-decimal pl-5 space-y-2 text-sm text-gray-200">
                {doc.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>

              {doc.commands.length > 0 && (
                <>
                  <h3 className="mt-8 font-medium">Commands & Snippets</h3>
                  <div className="mt-3 space-y-4">
                    {doc.commands.map((c) => (
                      <div
                        key={c.title}
                        className="rounded-xl border border-gray-800 bg-black/40 overflow-hidden"
                      >
                        <div className="px-4 py-3 border-b border-gray-800 flex items-center justify-between">
                          <div className="text-sm font-medium">{c.title}</div>
                          <div className="text-xs text-gray-400">{c.lang}</div>
                        </div>
                        <pre className="p-4 text-xs overflow-auto leading-relaxed">
                          <code>{c.code}</code>
                        </pre>
                      </div>
                    ))}
                  </div>
                </>
              )}

              <h3 className="mt-8 font-medium">Verification</h3>
              <ul className="mt-3 list-disc pl-5 space-y-2 text-sm text-gray-200">
                {doc.verification.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>

              <h3 className="mt-8 font-medium">Rollback</h3>
              <ul className="mt-3 list-disc pl-5 space-y-2 text-sm text-gray-200">
                {doc.rollback.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>

              <h3 className="mt-8 font-medium">Prevention</h3>
              <ul className="mt-3 list-disc pl-5 space-y-2 text-sm text-gray-200">
                {doc.prevention.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          </section>

          <aside className="rounded-2xl border border-gray-800 bg-black/30 p-6">
            <h3 className="font-medium">Related</h3>
            <p className="text-sm text-gray-400 mt-1">
              Verwandte Themen, damit du nicht im Kreis debuggen musst.
            </p>
            <div className="mt-4 space-y-2">
              {RUNBOOKS.filter((r) => r.slug !== runbook.slug)
                .filter((r) => r.tags.some((t) => runbook.tags.includes(t)))
                .slice(0, 8)
                .map((r) => (
                  <Link
                    key={r.slug}
                    href={`/runbook/${r.slug}`}
                    className="block rounded-xl border border-gray-800 bg-black/40 px-4 py-3 hover:bg-black/60 transition"
                  >
                    <div className="text-sm font-medium">{r.title}</div>
                    <div className="text-xs text-gray-400 mt-1 line-clamp-2">
                      {r.summary}
                    </div>
                  </Link>
                ))}
            </div>

            <div className="mt-6 rounded-xl border border-gray-800 bg-gradient-to-b from-cyan-500/10 to-purple-500/10 p-4">
              <div className="text-sm font-medium">Daypass = 24h Vault</div>
              <div className="text-xs text-gray-300 mt-1">
                Wenn du hier gelandet bist: hol dir den Daypass, aktiviere sofort und
                zieh dir die Pack-Downloads.
              </div>
              <Link
                href="/pricing"
                className="inline-flex mt-3 text-sm px-3 py-2 rounded-lg bg-white text-black font-medium hover:opacity-90"
              >
                Zum Pricing
              </Link>
            </div>
          </aside>
        </div>
      </Container>
    </main>
  );
}
