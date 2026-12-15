"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Loader2, MessageSquare, Save } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { agentFlowApi } from "@/lib/api";
import type { Agent, OllamaModelInfo } from "@/types/api";

export default function AgentDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const agentId = params.id;

  const [agent, setAgent] = useState<Agent | null>(null);
  const [models, setModels] = useState<OllamaModelInfo[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [model, setModel] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [data, modelList] = await Promise.all([
          agentFlowApi.getAgent(agentId),
          agentFlowApi.listOllamaModels().catch(() => []),
        ]);
        if (!active) return;
        setAgent(data);
        setName(data.name);
        setDescription(data.description);
        setModel(data.model);
        setSystemPrompt(data.system_prompt);
        setModels(modelList);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Agent tidak ditemukan.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [agentId]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const updated = await agentFlowApi.updateAgent(agentId, {
        name,
        description,
        model,
        system_prompt: systemPrompt,
      });
      setAgent(updated);
      setSavedMsg("Konfigurasi agent berhasil diperbarui.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan perubahan.");
    } finally {
      setSaving(false);
    }
  };

  const handleStartChat = async () => {
    if (!agent) return;
    try {
      const conv = await agentFlowApi.createConversation(
        agent.id,
        `Chat dengan ${agent.name}`
      );
      router.push(`/chat/${conv.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memulai chat.");
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/agents"
            className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Daftar Agents
          </Link>

          {agent && (
            <button
              onClick={handleStartChat}
              className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-orange-400"
            >
              <MessageSquare className="h-4 w-4" />
              Mulai Chat
            </button>
          )}
        </div>

        {loading ? (
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-orange-400" />
            Memuat konfigurasi agent...
          </div>
        ) : (
          <form
            onSubmit={handleSave}
            className="space-y-5 rounded-2xl border border-slate-800 bg-[#0d1322] p-6"
          >
            <div>
              <h1 className="text-xl font-bold text-white">
                Konfigurasi Agent
              </h1>
              <p className="mt-1 text-xs text-slate-400">
                Ubah nama, model Ollama, dan system prompt agent.
              </p>
            </div>

            {error && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
                {error}
              </div>
            )}

            {savedMsg && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-300">
                {savedMsg}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Nama Agent
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Model Ollama
                </label>
                <input
                  type="text"
                  required
                  list="detail-ollama-models"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
                <datalist id="detail-ollama-models">
                  {models.map((m) => (
                    <option key={m.name} value={m.name} />
                  ))}
                </datalist>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Deskripsi
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                System Prompt
              </label>
              <textarea
                required
                rows={6}
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:bg-orange-400 disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Simpan Perubahan
              </button>
            </div>
          </form>
        )}
      </div>
    </AppShell>
  );
}
