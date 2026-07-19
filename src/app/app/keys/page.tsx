"use client";

import { useEffect, useState } from "react";

interface KeyRow {
  id: string;
  name: string;
  prefix: string;
  lastUsedAt: string | null;
  createdAt: string;
}

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<KeyRow[]>([]);
  const [name, setName] = useState("");
  const [freshKey, setFreshKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    const res = await fetch("/api/keys");
    if (res.ok) setKeys((await res.json()).keys);
  }
  useEffect(() => {
    load();
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name || "Default key" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setFreshKey(data.key);
      setName("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create key.");
    } finally {
      setLoading(false);
    }
  }

  async function remove(id: string) {
    await fetch(`/api/keys/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <h1 className="text-2xl font-bold">API Keys</h1>
      <p className="text-sm text-muted">
        Analyze repositories programmatically from CI or your own tools.
      </p>

      <form onSubmit={create} className="mt-6 flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Key name (e.g. CI pipeline)"
          className="flex-1 rounded-lg border border-edge bg-surface-2 px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-black disabled:opacity-50"
        >
          Create key
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-red-600 dark:text-red-300">{error}</p>}

      {freshKey && (
        <div className="mt-4 rounded-lg border border-accent/40 bg-accent/5 p-4">
          <p className="text-sm font-medium text-accent">
            Copy your key now — it won&apos;t be shown again.
          </p>
          <code className="mt-2 block break-all rounded bg-surface-2 p-3 font-mono text-xs text-body">
            {freshKey}
          </code>
        </div>
      )}

      <div className="mt-8">
        <h2 className="mb-2 font-semibold">Your keys</h2>
        {keys.length === 0 ? (
          <p className="rounded-lg border border-dashed border-edge p-6 text-center text-sm text-faint">
            No API keys yet.
          </p>
        ) : (
          <div className="divide-y divide-edge overflow-hidden rounded-xl border border-edge bg-panel/40">
            {keys.map((k) => (
              <div key={k.id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <div className="font-medium">{k.name}</div>
                  <div className="font-mono text-xs text-faint">
                    {k.prefix}••••••••••••
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs text-faint">
                  <span>
                    {k.lastUsedAt
                      ? `Used ${new Date(k.lastUsedAt).toLocaleDateString()}`
                      : "Never used"}
                  </span>
                  <button
                    onClick={() => remove(k.id)}
                    className="text-red-600 dark:text-red-300 hover:underline"
                  >
                    Revoke
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-8 rounded-xl border border-edge bg-panel/40 p-5">
        <h2 className="font-semibold">Quick start</h2>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-surface-2 p-4 text-xs text-body">
{`curl -X POST https://<your-host>/api/v1/analyze \\
  -H "Authorization: Bearer rvk_your_key" \\
  -H "Content-Type: application/json" \\
  -d '{"url":"https://github.com/owner/repo"}'`}
        </pre>
        <p className="mt-2 text-xs text-faint">
          Returns repository metrics, per-file risk scores, and the dependency
          graph as JSON.
        </p>
      </div>
    </div>
  );
}
