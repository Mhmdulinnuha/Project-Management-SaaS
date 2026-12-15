"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Bot, Loader2, MessageSquare, Plus, Settings, Trash2 } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { agentFlowApi } from "@/lib/api";
import type { Agent, OllamaModelInfo } from "@/types/api";

export default function AgentsPage() {
  const router = useRouter();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [models, setModels] = useState<OllamaModelInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [model, setModel] = useState("llama3.2");
  const [systemPrompt, setSystemPrompt] = useState(
    "Kamu adalah asisten AI yang ramah, akurat, dan menjawab dalam Bahasa Indonesia secara ringkas."
  );
  const [submitting, setSubmitting] = useState(false);

  const loadAgents = async () => {
    setLoading(true);
    setError(null);
    try {
      const [agentList, modelList] = await Promise.all([
        agentFlowApi.listAgents(),
        agentFlowApi.listOllamaModels().catch(() => []),
      ]);
      setAgents(agentList);
      setModels(modelList);
      if (modelList.length > 0 && !modelList.some((m) => m.name === model)) {
        setModel(modelList[0].name);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat daftar agent.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAgents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const created = await agentFlowApi.createAgent({
        name,
        description,
        system_prompt: systemPrompt,
        model,
      });
      setAgents((prev) => [created, ...prev]);
      setName("");
      setDescription("");
      setShowCreateForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat agent.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus agent ini beserta seluruh percakapannya?")) return;
    try {
      await agentFlowApi.deleteAgent(id);
      setAgents((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus agent.");
    }
  };

  const handleStartChat = async (agent: Agent) => {
    try {
      const conv = await agentFlowApi.createConversation(
        agent.id,
        `Chat dengan ${agent.name}`
      );
      router.push(`/chat/${conv.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memulai percakapan.");
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">AI Agents</h1>
            <p className="mt-1 text-sm text-slate-400">
              Buat, konfigurasi system prompt, pilih model Ollama, dan kelola agent Anda.
            </p>
          </div>
          <button
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-orange-400"
          >
            <Plus className="h-4 w-4" />
            {showCreateForm ? "Tutup Form" : "Agent Baru"}
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
            {error}
          </div>
        )}

        {showCreateForm && (
          <form
            onSubmit={handleCreate}
            className="space-y-4 rounded-2xl border border-slate-800 bg-[#0d1322] p-6"
          >
            <h2 className="text-base font-semibold text-white">
              Buat AI Agent Baru
            </h2>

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
                  placeholder="Contoh: Rust Mentor"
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
                  list="ollama-models-list"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="llama3.2"
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
                <datalist id="ollama-models-list">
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
                placeholder="Membantu menjelaskan konsep Rust dan Axum"
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                System Prompt (Instruksi &amp; Karakter AI)
              </label>
              <textarea
                required
                rows={4}
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-orange-400 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Simpan Agent
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-orange-400" />
            Memuat daftar agent...
          </div>
        ) : agents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-[#0d1322]/60 p-10 text-center">
            <Bot className="mx-auto h-10 w-10 text-slate-500" />
            <h3 className="mt-3 text-base font-semibold text-white">
              Belum ada AI Agent
            </h3>
            <p className="mt-1 text-sm text-slate-400">
              Klik tombol &quot;Agent Baru&quot; untuk membuat AI Agent pertama Anda.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {agents.map((agent) => (
              <div
                key={agent.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0d1322] p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-white">{agent.name}</h3>
                    <span className="rounded-md bg-orange-500/15 px-2 py-0.5 text-[11px] font-medium text-orange-300">
                      {agent.model}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    {agent.description || "Tidak ada deskripsi."}
                  </p>
                  <div className="mt-3 rounded-lg border border-slate-800/80 bg-slate-900/60 p-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      System Prompt
                    </p>
                    <p className="mt-1 line-clamp-3 text-xs text-slate-300">
                      {agent.system_prompt}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-slate-800/80 pt-4">
                  <button
                    onClick={() => handleStartChat(agent)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-orange-500/15 px-3 py-2 text-xs font-medium text-orange-300 transition hover:bg-orange-500/25"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Chat
                  </button>
                  <Link
                    href={`/agents/${agent.id}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800"
                  >
                    <Settings className="h-3.5 w-3.5" />
                    Edit
                  </Link>
                  <button
                    onClick={() => handleDelete(agent.id)}
                    aria-label={`Hapus ${agent.name}`}
                    className="inline-flex items-center justify-center rounded-lg border border-slate-700 p-2 text-slate-400 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
