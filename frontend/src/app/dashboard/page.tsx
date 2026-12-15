"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  Bot,
  MessageSquare,
  MessagesSquare,
  Plus,
  RefreshCw,
} from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { agentFlowApi } from "@/lib/api";
import type { DashboardSummary, HealthResponse } from "@/types/api";

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashboardData, healthData] = await Promise.all([
        agentFlowApi.getDashboard(),
        agentFlowApi.getHealth().catch(() => null),
      ]);
      setSummary(dashboardData);
      setHealth(healthData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat data dashboard dari backend Rust."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Dashboard</h1>
            <p className="mt-1 text-sm text-slate-400">
              Ringkasan AI Agent, riwayat percakapan, dan status layanan.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={loadData}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <Link
              href="/agents"
              className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-orange-400"
            >
              <Plus className="h-4 w-4" />
              Buat Agent
            </Link>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
            {error}
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-[#0d1322] p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium">Total AI Agents</span>
              <Bot className="h-4 w-4 text-orange-400" />
            </div>
            <p className="mt-3 text-3xl font-bold text-white">
              {loading ? "..." : summary?.total_agents ?? 0}
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0d1322] p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium">Total Percakapan</span>
              <MessageSquare className="h-4 w-4 text-sky-400" />
            </div>
            <p className="mt-3 text-3xl font-bold text-white">
              {loading ? "..." : summary?.total_conversations ?? 0}
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0d1322] p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium">Total Pesan</span>
              <MessagesSquare className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-3 text-3xl font-bold text-white">
              {loading ? "..." : summary?.total_messages ?? 0}
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0d1322] p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium">Status Sistem</span>
              <Activity className="h-4 w-4 text-purple-400" />
            </div>
            <div className="mt-3 space-y-1 text-xs">
              <p className="text-slate-300">
                Database:{" "}
                <span
                  className={
                    health?.database === "connected"
                      ? "font-semibold text-emerald-400"
                      : "font-semibold text-amber-400"
                  }
                >
                  {health?.database ?? "unknown"}
                </span>
              </p>
              <p className="text-slate-300">
                Ollama:{" "}
                <span
                  className={
                    health?.ollama === "reachable"
                      ? "font-semibold text-emerald-400"
                      : "font-semibold text-amber-400"
                  }
                >
                  {health?.ollama ?? "unknown"}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Recent Agents & Recent Conversations */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-800 bg-[#0d1322] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">
                Agent Terbaru
              </h2>
              <Link
                href="/agents"
                className="text-xs font-medium text-orange-400 hover:underline"
              >
                Lihat semua
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {!loading && summary?.recent_agents.length === 0 && (
                <p className="text-sm text-slate-400">
                  Belum ada agent. Buat agent pertama Anda untuk mulai chatting.
                </p>
              )}

              {summary?.recent_agents.map((agent) => (
                <Link
                  key={agent.id}
                  href={`/agents/${agent.id}`}
                  className="block rounded-lg border border-slate-800 bg-slate-900/60 p-3.5 transition hover:border-orange-500/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium text-white">{agent.name}</p>
                    <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-orange-300">
                      {agent.model}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-xs text-slate-400">
                    {agent.description || agent.system_prompt}
                  </p>
                </Link>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-slate-800 bg-[#0d1322] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">
                Percakapan Terbaru
              </h2>
              <Link
                href="/chat"
                className="text-xs font-medium text-orange-400 hover:underline"
              >
                Buka Chat
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {!loading && summary?.recent_conversations.length === 0 && (
                <p className="text-sm text-slate-400">
                  Belum ada riwayat percakapan.
                </p>
              )}

              {summary?.recent_conversations.map((conv) => (
                <Link
                  key={conv.id}
                  href={`/chat/${conv.id}`}
                  className="block rounded-lg border border-slate-800 bg-slate-900/60 p-3.5 transition hover:border-sky-500/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium text-white">{conv.title}</p>
                    <span className="text-[11px] text-slate-400">
                      {conv.message_count} pesan
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Agent: {conv.agent_name} ({conv.agent_model})
                  </p>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
