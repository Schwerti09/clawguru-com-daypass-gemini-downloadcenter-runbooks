import type { RunbookEntry } from "@/lib/pseo";

export type CodeBlock = { title: string; lang: string; code: string };
export type RunbookDoc = {
  title: string;
  lead: string;
  provider?: string;
  topic: string;
  quickTriage: string[];
  steps: string[];
  commands: CodeBlock[];
  verification: string[];
  rollback: string[];
  prevention: string[];
};

const PROVIDERS = new Set(["hetzner", "digitalocean", "aws", "gcp", "azure", "cloudflare", "vercel", "netlify"]);

function splitSlug(slug: string) {
  const parts = slug.split("-").filter(Boolean);
  const first = parts[0];
  const provider = first && PROVIDERS.has(first) ? first : undefined;
  const topic = provider ? parts.slice(1).join("-") : parts.join("-");
  return { provider, topic };
}

function asTitle(s: string) {
  return s
    .split("-")
    .map((p) => (p.length <= 3 ? p.toUpperCase() : p[0].toUpperCase() + p.slice(1)))
    .join(" ");
}

function baseDoc(entry: RunbookEntry): Omit<RunbookDoc, "quickTriage" | "steps" | "commands" | "verification" | "rollback" | "prevention"> {
  const { provider, topic } = splitSlug(entry.slug);
  return {
    title: entry.title,
    lead: entry.summary,
    provider,
    topic,
  };
}

/**
 * Build a detailed runbook document from a lightweight entry.
 * This keeps the catalog (1000+) small, but renders rich content per slug.
 */
export function buildRunbookDoc(entry: RunbookEntry): RunbookDoc {
  const base = baseDoc(entry);
  const topic = base.topic;
  const provider = base.provider;

  // --- Known, high-value runbooks with concrete steps + commands ---
  const KNOWN: Record<string, () => RunbookDoc> = {
    "firewall-baseline": () => ({
      ...base,
      quickTriage: [
        "Prüfe, ob nur die nötigen Ports offen sind (SSH, Web, ggf. DB nur intern).",
        "Stelle sicher, dass nur bekannte IPs Admin-Ports erreichen.",
        "Aktiviere Logging für DROP/REJECT-Regeln (kurzzeitig, sonst Log-Spam).",
      ],
      steps: [
        "Inventar: Welche Dienste laufen wirklich? (ss -tulpn / docker ps)",
        "Erlaube nur: 22 (SSH) *nur von Admin-IP*, 80/443 public, alles andere block.",
        "Setze Default-Policies auf DENY (eingehend) und ALLOW (ausgehend).",
        "Optional: Rate-Limit für SSH (fail2ban oder ufw limit).",
      ],
      commands: [
        {
          title: "UFW Baseline (Ubuntu/Debian)",
          lang: "bash",
          code: [
            "sudo ufw default deny incoming",
            "sudo ufw default allow outgoing",
            "sudo ufw allow 80/tcp",
            "sudo ufw allow 443/tcp",
            "# SSH nur von deiner Admin-IP:",
            "sudo ufw allow from <DEINE_ADMIN_IP> to any port 22 proto tcp",
            "sudo ufw enable",
            "sudo ufw status verbose",
          ].join("\n"),
        },
        {
          title: "nftables Minimal (Debian 12+) – skeleton",
          lang: "bash",
          code: [
            "sudo apt-get install -y nftables",
            "sudo systemctl enable --now nftables",
            "sudo nano /etc/nftables.conf",
            "sudo nft -f /etc/nftables.conf",
          ].join("\n"),
        },
      ],
      verification: [
        "Von außen scannen (nur deine IP): nmap -Pn <HOST>.",
        "SSH von nicht-Admin-IP muss scheitern.",
        "Web erreichbar: curl -I https://<DOMAIN>.",
      ],
      rollback: [
        "UFW: sudo ufw disable (nur zur Not, danach sauber neu setzen).",
        "nftables: sudo systemctl stop nftables (nur temporär).",
      ],
      prevention: [
        "Admin-Ports nie public lassen.",
        "Security Groups / Cloud Firewalls bevorzugen (providerseitig, vor VM).",
        "Regelmäßig Audit: offene Ports + Nutzer + SSH-Keys.",
      ],
    }),

    "ssh-hardening": () => ({
      ...base,
      quickTriage: [
        "Passwort-Login deaktivieren.",
        "Root-Login deaktivieren.",
        "SSH nur von Admin-IP oder per VPN erreichbar machen.",
      ],
      steps: [
        "Erstelle einen Admin-User mit sudo-Rechten.",
        "Aktiviere Key-Only Auth (PasswordAuthentication no).",
        "Deaktiviere PermitRootLogin.",
        "Setze AllowUsers auf explizite Benutzer.",
        "Neustart sshd, dann neue Session testen – erst dann alte schließen.",
      ],
      commands: [
        {
          title: "sshd_config – sichere Defaults",
          lang: "config",
          code: [
            "# /etc/ssh/sshd_config",
            "Port 22",
            "PermitRootLogin no",
            "PasswordAuthentication no",
            "PubkeyAuthentication yes",
            "KbdInteractiveAuthentication no",
            "X11Forwarding no",
            "AllowTcpForwarding no",
            "AllowAgentForwarding no",
            "ClientAliveInterval 300",
            "ClientAliveCountMax 2",
            "AllowUsers admin",
          ].join("\n"),
        },
        {
          title: "Apply",
          lang: "bash",
          code: [
            "sudo sshd -t",
            "sudo systemctl reload ssh",
            "# Optional: fail2ban",
            "sudo apt-get install -y fail2ban",
          ].join("\n"),
        },
      ],
      verification: [
        "Neuer Login klappt nur mit Key.",
        "Root-Login scheitert.",
        "Auth-Logs prüfen: journalctl -u ssh -n 100.",
      ],
      rollback: [
        "Wenn ausgesperrt: Provider-Konsole/Rescue Mode → sshd_config zurück.",
      ],
      prevention: [
        "SSH per Cloud Firewall einschränken.",
        "Keys rotieren, wenn ein Gerät kompromittiert ist.",
      ],
    }),

    "ws-origin-hardening": () => ({
      ...base,
      quickTriage: [
        "Websocket-Origin muss auf bekannte Domains beschränkt sein.",
        "CORS ist nicht gleich WS-Origin – beides prüfen.",
        "Reverse Proxy darf nicht blind upgraden.",
      ],
      steps: [
        "Liste erlaubter Origins definieren (prod + staging).",
        "Im Proxy (nginx) Origin-Header matchen und nur dann upgrade erlauben.",
        "App-seitig zusätzlich prüfen (defense in depth).",
      ],
      commands: [
        {
          title: "nginx map + upgrade",
          lang: "nginx",
          code: [
            "map $http_origin $allowed_origin {",
            "  default 0;",
            "  ~^https://(www\\.)?clawguru\\.(org|com)$ 1;",
            "  ~^https://staging\\.clawguru\\.(org|com)$ 1;",
            "}",
            "",
            "server {",
            "  location /ws/ {",
            "    if ($allowed_origin = 0) { return 403; }",
            "    proxy_http_version 1.1;",
            "    proxy_set_header Upgrade $http_upgrade;",
            "    proxy_set_header Connection \"upgrade\";",
            "    proxy_set_header Origin $http_origin;",
            "    proxy_pass http://127.0.0.1:3000;",
            "  }",
            "}",
          ].join("\n"),
        },
      ],
      verification: [
        "Mit erlaubtem Origin verbinden (Browser) → OK.",
        "Mit fremdem Origin (curl mit Origin Header) → 403.",
      ],
      rollback: [
        "Map-Regel temporär auf allow-all (nur kurz) und Ursache analysieren.",
      ],
      prevention: [
        "Allowed Origin Liste versionieren.",
        "Monitoring auf 403/101 Upgrades.",
      ],
    }),

    "stripe-webhook-signature-mismatch": () => ({
      ...base,
      quickTriage: [
        "Stimmt der Webhook Signing Secret (whsec_…)?",
        "Nutzt du raw body? JSON.parse zerstört die Signatur.",
        "Ist der Endpoint-URL korrekt (prod vs preview)?",
      ],
      steps: [
        "In Stripe Dashboard den Endpoint öffnen und Signing Secret kopieren.",
        "Im Code sicherstellen: raw body lesen und an stripe.webhooks.constructEvent übergeben.",
        "Event-Typen whitelisten und 200 schnell zurückgeben.",
        "Test-Event senden und Netlify Function Logs prüfen.",
      ],
      commands: [
        {
          title: "Node/Next – raw body + constructEvent",
          lang: "ts",
          code: [
            "import Stripe from 'stripe';",
            "import { headers } from 'next/headers';",
            "",
            "export async function POST(req: Request) {",
            "  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2024-06-20' });",
            "  const sig = headers().get('stripe-signature');",
            "  const body = await req.text();",
            "  const event = stripe.webhooks.constructEvent(body, sig!, process.env.STRIPE_WEBHOOK_SECRET!);",
            "  // handle event.type...",
            "  return new Response('ok', { status: 200 });",
            "}",
          ].join("\n"),
        },
      ],
      verification: [
        "Stripe → Webhooks → Send test event → 200.",
        "Logs zeigen event.id + event.type.",
      ],
      rollback: [
        "Wenn prod kaputt: Endpoint auf 'disabled' setzen, Checkout weiterlaufen lassen.",
      ],
      prevention: [
        "Secrets pro Context (Preview/Prod) sauber setzen.",
        "Never log secrets.",
      ],
    }),

    "502-bad-gateway": () => ({
      ...base,
      quickTriage: [
        "Proxy erreicht Upstream nicht (App down/port falsch).",
        "Timeouts/Memory: Prozess stirbt oder hängt.",
        "TLS/HTTP2 Mismatch in Proxy-Kette.",
      ],
      steps: [
        "Upstream prüfen: curl http://127.0.0.1:PORT/health.",
        "Logs: nginx error.log + app logs.",
        "Port/Socket in Proxy Config prüfen.",
        "Timeouts anpassen und App-Ressourcen prüfen.",
      ],
      commands: [
        { title: "Quick checks", lang: "bash", code: [
          "sudo ss -tulpn | grep LISTEN",
          "curl -i http://127.0.0.1:3000/api/health",
          "sudo tail -n 200 /var/log/nginx/error.log",
          "docker logs --tail=200 <container>",
        ].join("\n") },
      ],
      verification: [
        "502 verschwindet, 200 von /health.",
        "Fehler-Raten fallen.",
      ],
      rollback: [
        "Rollback auf letzte funktionierende Version/Container tag.",
      ],
      prevention: [
        "Healthchecks + auto restart.",
        "Resource limits + alerts.",
      ],
    }),

    "econnreset": () => ({
      ...base,
      quickTriage: [
        "Connection reset by peer: Gegenstelle beendet Verbindung.",
        "Häufig: Proxy timeouts, idle connection close, TLS termination.",
      ],
      steps: [
        "Identifiziere, welche Gegenstelle resettet: client→proxy oder proxy→upstream.",
        "Timeouts/keepalive anpassen.",
        "Bei Node: server.keepAliveTimeout / headersTimeout prüfen.",
      ],
      commands: [
        { title: "Nginx timeouts", lang: "nginx", code: [
          "proxy_read_timeout 60s;",
          "proxy_send_timeout 60s;",
          "keepalive_timeout 65s;",
        ].join("\n") },
      ],
      verification: [
        "Fehler verschwindet unter Lasttest.",
      ],
      rollback: [
        "Timeouts zurücksetzen, wenn Nebenwirkungen (z.B. zu viele offene Conns).",
      ],
      prevention: [
        "Load tests nach Config Changes.",
        "Dashboards auf 499/502/ECONNRESET.",
      ],
    }),

    "next-env-leak": () => ({
      ...base,
      quickTriage: [
        "Alles mit NEXT_PUBLIC_ wird im Client gebündelt.",
        "Server-Secrets dürfen nie in Client Components oder static rendering landen.",
      ],
      steps: [
        "Suche nach process.env.* in Client Components (" + "\"use client\"" + ").",
        "Entferne server-only env aus UI, API-only verwenden.",
        "Nutze server actions / route handlers für Secret-Work.",
        "Aktiviere Secrets scanning / CI checks.",
      ],
      commands: [
        { title: "Repo audit", lang: "bash", code: [
          "rg \"process\\.env\" -n",
          "rg \"NEXT_PUBLIC_\" -n",
        ].join("\n") },
      ],
      verification: [
        "Build output enthält keine secrets (Netlify scan clean).",
      ],
      rollback: [
        "Revert commit, der Secret in UI introduced.",
      ],
      prevention: [
        "Lint rule: forbid process.env in client components.",
        "Secrets only on server routes.",
      ],
    }),

    "docker-secrets": () => ({
      ...base,
      quickTriage: [
        "Keine Secrets in .env committed.",
        "Docker secrets / env files nur runtime.",
      ],
      steps: [
        "Secrets in .env.local (nicht committen) oder Secret Store.",
        "In Compose: secrets: mounten und in app lesen.",
      ],
      commands: [
        { title: "docker compose secrets", lang: "yaml", code: [
          "services:",
          "  app:",
          "    image: your/app",
          "    secrets:",
          "      - stripe_key",
          "secrets:",
          "  stripe_key:",
          "    file: ./secrets/stripe_key.txt",
        ].join("\n") },
      ],
      verification: [
        "Secrets erscheinen nicht in docker inspect output.",
      ],
      rollback: [
        "Fallback: env vars, aber niemals committen.",
      ],
      prevention: [
        "Git hooks + secret scanning.",
      ],
    }),
  };

  // Pick known by exact topic match.
  if (KNOWN[topic]) return KNOWN[topic]();

  // --- Generic but still useful: tailor by keywords ---
  const humanTopic = asTitle(topic);
  const maybeProvider = provider ? provider.toUpperCase() : "";

  const quickTriage = [
    "Reproduzieren: Kannst du den Fehler sicher auslösen?",
    "Logs zuerst: Proxy + App + System (letzte 15 Minuten).",
    "Rollback-Option prüfen (letzte stabile Version/Config).",
  ];

  // Keyword-specific hints
  const steps: string[] = [
    "Symptom isolieren (Client vs Server vs Netzwerk).",
    "Config diff prüfen (was hat sich geändert?).",
    "Fix anwenden (klein, reversibel, messbar).",
    "Verifizieren (Healthcheck + realer Use-Case).",
  ];

  const commands: CodeBlock[] = [
    {
      title: "Minimal-Triage",
      lang: "bash",
      code: [
        "date",
        "uptime",
        "df -h",
        "free -h",
        "sudo ss -tulpn | head",
        "journalctl -n 200 --no-pager",
      ].join("\n"),
    },
  ];

  if (topic.includes("nginx")) {
    steps.unshift("nginx config testen und reload ohne downtime.");
    commands.push({
      title: "nginx config test",
      lang: "bash",
      code: ["sudo nginx -t", "sudo systemctl reload nginx", "sudo tail -n 200 /var/log/nginx/error.log"].join("\n"),
    });
  }
  if (topic.includes("docker")) {
    steps.unshift("Container status prüfen (restarts, healthchecks, logs).",
    );
    commands.push({
      title: "docker quick",
      lang: "bash",
      code: ["docker ps", "docker compose ps", "docker logs --tail=200 <container>", "docker stats --no-stream"].join("\n"),
    });
  }
  if (topic.includes("stripe")) {
    steps.unshift("Stripe Dashboard → Events prüfen (Fehler/Retry).",
    );
    commands.push({
      title: "Stripe webhook sanity",
      lang: "bash",
      code: ["# Prüfe ENV auf dem Server (ohne Ausgabe von Secrets!)", "node -e \"console.log(Boolean(process.env.STRIPE_SECRET_KEY))\""].join("\n"),
    });
  }

  return {
    ...base,
    title: entry.title || `${humanTopic} ${maybeProvider}`.trim(),
    lead: entry.summary || `Runbook für ${humanTopic}.`,
    quickTriage,
    steps,
    commands,
    verification: [
      "Erwartetes Verhalten tritt wieder auf (kein Error Spike).",
      "Healthcheck ist grün.",
      "Logs zeigen keine neuen Warnungen.",
    ],
    rollback: [
      "Zur letzten Version/Config zurück (Git tag / Container tag / Backup).",
      "Rollback dokumentieren + Ursache später sauber fixen.",
    ],
    prevention: [
      "Postmortem: root cause + guardrail.",
      "Monitoring/Alerting auf dieses Pattern.",
      "Runbook aktualisieren mit dem neuen Wissen.",
    ],
  };
}
