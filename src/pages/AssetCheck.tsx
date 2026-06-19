import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, XCircle, Loader2, RefreshCw } from "lucide-react";

type Asset = { label: string; url: string };
type Result = Asset & { ok: boolean | null; status?: number; error?: string };

const ASSETS: Asset[] = [
  { label: "Favicon (ICO)", url: "/favicon.ico" },
  { label: "Favicon (PNG)", url: "/favicon.png" },
  { label: "Web App Manifest", url: "/manifest.webmanifest" },
  { label: "Manifest (legacy)", url: "/manifest.json" },
  { label: "Apple Touch Icon", url: "/apple-touch-icon.png" },
  { label: "Icon 192", url: "/icon-192.png" },
  { label: "Icon 512", url: "/icon-512.png" },
  { label: "OG Image", url: "/og-image.png" },
  { label: "Robots", url: "/robots.txt" },
];

const check = async (a: Asset): Promise<Result> => {
  try {
    const r = await fetch(a.url, { method: "GET", cache: "no-cache" });
    return { ...a, ok: r.ok, status: r.status };
  } catch (e) {
    return { ...a, ok: false, error: (e as Error).message };
  }
};

const AssetCheck = () => {
  const [results, setResults] = useState<Result[]>(ASSETS.map((a) => ({ ...a, ok: null })));
  const [running, setRunning] = useState(false);

  const run = async () => {
    setRunning(true);
    setResults(ASSETS.map((a) => ({ ...a, ok: null })));
    const out = await Promise.all(ASSETS.map(check));
    setResults(out);
    setRunning(false);
  };

  useEffect(() => { run(); }, []);

  const okCount = results.filter((r) => r.ok === true).length;
  const failCount = results.filter((r) => r.ok === false).length;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="px-4 py-4 border-b border-border bg-background/80 backdrop-blur sticky top-0 z-30">
        <div className="container mx-auto flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
            <ArrowLeft className="w-4 h-4" /> Home
          </Link>
          <h1 className="font-display text-base sm:text-lg font-bold text-foreground">Asset Health Check</h1>
          <button
            onClick={run}
            disabled={running}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-primary text-primary-foreground disabled:opacity-60"
          >
            {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            Re-run
          </button>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-8 max-w-3xl">
        <p className="text-sm text-muted-foreground mb-4">
          Internal page. Verifies that key logo, icon, and manifest URLs respond at runtime.
        </p>

        <div className="flex gap-3 mb-6 text-sm">
          <span className="px-3 py-1.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold">
            OK: {okCount}
          </span>
          <span className="px-3 py-1.5 rounded-full bg-red-500/15 text-red-700 dark:text-red-300 font-semibold">
            Missing: {failCount}
          </span>
        </div>

        <ul className="space-y-2">
          {results.map((r) => (
            <li key={r.url} className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-border bg-card">
              <div className="flex items-center gap-3 min-w-0">
                {r.ok === null && <Loader2 className="w-5 h-5 text-muted-foreground animate-spin shrink-0" />}
                {r.ok === true && <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />}
                {r.ok === false && <XCircle className="w-5 h-5 text-red-500 shrink-0" />}
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-foreground truncate">{r.label}</div>
                  <a href={r.url} target="_blank" rel="noreferrer" className="text-xs text-muted-foreground truncate block hover:underline">
                    {r.url}
                  </a>
                </div>
              </div>
              <span className="text-xs font-mono text-muted-foreground shrink-0">
                {r.ok === null ? "…" : r.status ?? (r.error ? "ERR" : "—")}
              </span>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
};

export default AssetCheck;
