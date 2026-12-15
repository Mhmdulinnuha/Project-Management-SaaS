"use client";

import { useEffect, useState } from "react";
import { Activity, CheckCircle2, Clock, RefreshCw, XCircle } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { agentFlowApi } from "@/lib/api";
import type { HealthResponse, MonitoringSummary } from "@/types/api";

export default function MonitoringPage() {
  const [summary, setSummary] = useState<MonitoringSummary | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMonitoring = async () => {
    setLoading(true);
    setError(null);
    try {
      const [monData, healthData] = await Promise.all([
        agentFlowApi.getMonitoring(40),
        agentFlowApi.getHealth().catch(() => null),
      ]);
      setSummary(monData);
      setHealth(healthData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat data monitoring API."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMonitoring();
  }, []);

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">API Monitoring</h1>
            <p className="mt-1 text-sm text-slate-400">
              Pantau aktivitas request REST API Rust, status proses, dan koneksi layanan.
            </p>
          </div>
          <button
            onClick={loadMonitoring}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-[#0d1322] p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium">Total Requests</span>
              <Activity className="h-4 w-4 text-orange-400" />
            </div>
            <p className="mt-3 text-2xl font-bold text-white">
              {loading ? "..." : summary?.total_requests ?? 0}
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0d1322] p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium">Sukses (&lt; 400)</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-3 text-2xl font-bold text-emerald-400">
              {loading ? "..." : summary?.success_requests ?? 0}
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0d1322] p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium">Error (&gt;= 400)</span>
              <XCircle className="h-4 w-4 text-red-400" />
            </div>
            <p className="mt-3 text-2xl font-bold text-red-400">
              {loading ? "..." : summary?.error_requests ?? 0}
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0d1322] p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium">Rata-rata Latensi</span>
              <Clock className="h-4 w-4 text-sky-400" />
            </div>
            <p className="mt-3 text-2xl font-bold text-white">
              {loading ? "..." : `${summary?.avg_duration_ms ?? 0} ms`}
            </p>
          </div>
        </div>

        {/* Service Health Bar */}
        <div className="flex flex-wrap gap-4 rounded-xl border border-slate-800 bg-[#0d1322] p-4 text-xs">
          <span className="text-slate-400">
            Backend:{" "}
            <strong className="text-white">{health?.status ?? "offline"}</strong>
          </span>
          <span className="text-slate-400">
            Supabase PostgreSQL:{" "}
            <strong
              className={
                health?.database === "connected"
                  ? "text-emerald-400"
                  : "text-amber-400"
              }
            >
              {health?.database ?? "unknown"}
            </strong>
          </span>
          <span className="text-slate-400">
            Ollama AI:{" "}
            <strong
              className={
                health?.ollama === "reachable"
                  ? "text-emerald-400"
                  : "text-amber-400"
              }
            >
              {health?.ollama ?? "unknown"}
            </strong>
          </span>
        </div>

        {/* Recent API Logs Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0d1322]">
          <div className="border-b border-slate-800 px-5 py-4">
            <h2 className="text-sm font-semibold text-white">
              Aktivitas Request Terbaru
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-slate-900/60 text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Method</th>
                  <th className="px-5 py-3 font-medium">Endpoint</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Durasi</th>
                  <th className="px-5 py-3 font-medium">Waktu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {!loading && summary?.recent_logs.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-6 text-center text-slate-500"
                    >
                      Belum ada aktivitas API yang tercatat.
                    </td>
                  </tr>
                )}

                {summary?.recent_logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-900/40">
                    <td className="px-5 py-3 font-mono font-semibold text-orange-300">
                      {log.method}
                    </td>
                    <td className="px-5 py-3 font-mono text-slate-200">
                      {log.path}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-md px-2 py-0.5 font-medium ${
                          log.status_code < 400
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-red-500/15 text-red-300"
                        }`}
                      >
                        {log.status_code}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-300">
                      {log.duration_ms} ms
                    </td>
                    <td className="px-5 py-3 text-slate-400">
                      {new Date(log.created_at).toLocaleString("id-ID")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
