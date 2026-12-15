"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Bot,
  Loader2,
  MessageSquarePlus,
  Send,
  Trash2,
  User,
} from "lucide-react";

import { agentFlowApi } from "@/lib/api";
import type {
  Agent,
  ConversationDetailResponse,
  ConversationSummary,
} from "@/types/api";

interface ChatWorkspaceProps {
  activeConversationId?: string;
}

export function ChatWorkspace({ activeConversationId }: ChatWorkspaceProps) {
  const router = useRouter();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [detail, setDetail] = useState<ConversationDetailResponse | null>(null);

  const [selectedAgentId, setSelectedAgentId] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [promptInput, setPromptInput] = useState("");

  const [loadingSidebar, setLoadingSidebar] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [creatingConv, setCreatingConv] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const loadSidebar = async () => {
    setLoadingSidebar(true);
    try {
      const [agentList, convList] = await Promise.all([
        agentFlowApi.listAgents(),
        agentFlowApi.listConversations(),
      ]);
      setAgents(agentList);
      setConversations(convList);
      if (agentList.length > 0 && !selectedAgentId) {
        setSelectedAgentId(agentList[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data chat.");
    } finally {
      setLoadingSidebar(false);
    }
  };

  useEffect(() => {
    loadSidebar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!activeConversationId) {
      setDetail(null);
      return;
    }

    let active = true;
    setLoadingMessages(true);
    setError(null);

    agentFlowApi
      .getConversation(activeConversationId)
      .then((res) => {
        if (active) setDetail(res);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Percakapan tidak ditemukan."
          );
        }
      })
      .finally(() => {
        if (active) setLoadingMessages(false);
      });

    return () => {
      active = false;
    };
  }, [activeConversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [detail?.messages.length]);

  const handleCreateConversation = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAgentId) return;

    setCreatingConv(true);
    setError(null);
    try {
      const created = await agentFlowApi.createConversation(
        selectedAgentId,
        newTitle.trim() || undefined
      );
      setNewTitle("");
      await loadSidebar();
      router.push(`/chat/${created.id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal membuat percakapan baru."
      );
    } finally {
      setCreatingConv(false);
    }
  };

  const handleDeleteConversation = async (id: string) => {
    if (!confirm("Hapus riwayat percakapan ini?")) return;
    try {
      await agentFlowApi.deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConversationId === id) {
        router.push("/chat");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menghapus percakapan."
      );
    }
  };

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeConversationId || !promptInput.trim() || sending) return;

    const text = promptInput.trim();
    setPromptInput("");
    setSending(true);
    setError(null);

    try {
      const res = await agentFlowApi.sendMessage(activeConversationId, text);
      setDetail((prev) =>
        prev
          ? {
              ...prev,
              messages: [
                ...prev.messages,
                res.user_message,
                res.assistant_message,
              ],
            }
          : prev
      );
      loadSidebar();
    } catch (err) {
      setPromptInput(text);
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengirim pesan ke Ollama via backend Rust."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto grid h-[calc(100vh-5rem)] max-w-7xl gap-4 lg:grid-cols-[320px_1fr]">
      {/* Left Panel: Riwayat Percakapan & Buat Percakapan Baru */}
      <aside className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0d1322]">
        <div className="border-b border-slate-800 p-4">
          <h2 className="text-sm font-semibold text-white">
            Mulai Percakapan Baru
          </h2>

          {agents.length === 0 && !loadingSidebar ? (
            <p className="mt-2 text-xs text-slate-400">
              Belum ada agent.{" "}
              <Link href="/agents" className="text-orange-400 hover:underline">
                Buat agent dulu
              </Link>
              .
            </p>
          ) : (
            <form onSubmit={handleCreateConversation} className="mt-3 space-y-2.5">
              <select
                value={selectedAgentId}
                onChange={(e) => setSelectedAgentId(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
              >
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.model})
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Judul sesi (opsional)"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-orange-500 focus:outline-none"
              />

              <button
                type="submit"
                disabled={creatingConv || !selectedAgentId}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-orange-500 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-orange-400 disabled:opacity-60"
              >
                {creatingConv ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                )}
                Buat Sesi Chat
              </button>
            </form>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Riwayat Percakapan
          </p>

          <div className="mt-2 space-y-1.5">
            {loadingSidebar && (
              <p className="px-2 text-xs text-slate-400">Memuat riwayat...</p>
            )}

            {!loadingSidebar && conversations.length === 0 && (
              <p className="px-2 text-xs text-slate-500">
                Belum ada percakapan tersimpan.
              </p>
            )}

            {conversations.map((conv) => {
              const isActive = conv.id === activeConversationId;
              return (
                <div
                  key={conv.id}
                  className={`group flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 transition ${
                    isActive
                      ? "border-orange-500/40 bg-orange-500/10"
                      : "border-transparent hover:bg-slate-800/60"
                  }`}
                >
                  <Link href={`/chat/${conv.id}`} className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-white">
                      {conv.title}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">
                      {conv.agent_name} • {conv.message_count} pesan
                    </p>
                  </Link>
                  <button
                    onClick={() => handleDeleteConversation(conv.id)}
                    aria-label="Hapus percakapan"
                    className="rounded p-1 text-slate-500 opacity-0 transition hover:bg-red-500/10 hover:text-red-300 group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Main Chat Area */}
      <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0d1322]">
        {!activeConversationId ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <Bot className="h-12 w-12 text-orange-400" />
            <h1 className="mt-4 text-lg font-semibold text-white">
              AI Chat Workspace
            </h1>
            <p className="mt-1.5 max-w-md text-sm text-slate-400">
              Pilih riwayat percakapan di sebelah kiri atau buat sesi chat baru
              dengan salah satu AI Agent Anda.
            </p>
          </div>
        ) : (
          <>
            <header className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
              <div>
                <h1 className="text-sm font-semibold text-white">
                  {detail?.conversation.title || "Memuat percakapan..."}
                </h1>
                {detail && (
                  <p className="text-xs text-slate-400">
                    Agent: {detail.agent_name} • Model:{" "}
                    <span className="text-orange-300">{detail.agent_model}</span>
                  </p>
                )}
              </div>
            </header>

            {error && (
              <div className="mx-5 mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-200">
                {error}
              </div>
            )}

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {loadingMessages && (
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <Loader2 className="h-4 w-4 animate-spin text-orange-400" />
                  Memuat pesan...
                </div>
              )}

              {!loadingMessages && detail?.messages.length === 0 && (
                <p className="text-center text-sm text-slate-500">
                  Mulai kirim pesan pertama ke {detail.agent_name}.
                </p>
              )}

              {detail?.messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    {!isUser && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/15 text-orange-400">
                        <Bot className="h-4 w-4" />
                      </div>
                    )}
                    <div
                      className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        isUser
                          ? "bg-orange-500 text-slate-950"
                          : "border border-slate-800 bg-slate-900/90 text-slate-100"
                      }`}
                    >
                      {msg.content}
                    </div>
                    {isUser && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-slate-300">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                );
              })}

              {sending && (
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/15 text-orange-400">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/90 px-4 py-3 text-xs text-slate-300">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-orange-400" />
                    Agent sedang memproses jawaban via Ollama...
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            <form
              onSubmit={handleSendMessage}
              className="flex items-end gap-3 border-t border-slate-800 p-4"
            >
              <textarea
                rows={2}
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage(e);
                  }
                }}
                placeholder="Tulis pesan untuk AI Agent... (Enter untuk kirim, Shift+Enter baris baru)"
                className="flex-1 resize-none rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-orange-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !promptInput.trim()}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 text-xs font-semibold text-slate-950 transition hover:bg-orange-400 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                Kirim
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
