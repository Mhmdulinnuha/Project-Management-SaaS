"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowRight, Bot, Cpu, ShieldCheck, Sparkles } from "lucide-react";

import { getSupabaseClient } from "@/lib/supabase";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    const supabase = getSupabaseClient();
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        router.replace("/dashboard");
      }
    });
  }, [router]);

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500/15 text-orange-400 ring-1 ring-orange-500/30">
            <Cpu className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-white">
            AgentFlow Rust
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-300 transition hover:text-white"
          >
            Masuk
          </Link>
          <Link
            href="/register"
            className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-orange-400"
          >
            Daftar
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-16 lg:py-24">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3.5 py-1 text-xs font-medium text-orange-300">
            <Sparkles className="h-3.5 w-3.5" />
            Rust Axum + Supabase + Ollama Local AI
          </span>
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Bangun, Kelola, dan Jalankan AI Agent Anda Sendiri.
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-slate-400">
            AgentFlow Rust adalah platform manajemen AI Agent full-stack dengan
            backend performa tinggi menggunakan Rust (Axum + SQLx), autentikasi
            &amp; RLS Supabase, serta model AI lokal melalui Ollama.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-orange-400"
            >
              Mulai Sekarang
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
            >
              Masuk ke Dashboard
            </Link>
          </div>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-[#0d1322] p-6">
            <Bot className="h-7 w-7 text-orange-400" />
            <h2 className="mt-4 text-base font-semibold text-white">
              Custom System Prompt
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Atur karakter, instruksi, dan model Ollama untuk setiap AI Agent
              sesuai kebutuhan proyek Anda.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0d1322] p-6">
            <ShieldCheck className="h-7 w-7 text-emerald-400" />
            <h2 className="mt-4 text-base font-semibold text-white">
              Keamanan JWT &amp; RLS
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Verifikasi signature JWT Supabase di backend Rust serta isolasi
              data pengguna dengan PostgreSQL Row Level Security.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0d1322] p-6">
            <Cpu className="h-7 w-7 text-sky-400" />
            <h2 className="mt-4 text-base font-semibold text-white">
              Ollama &amp; Monitoring
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Terhubung langsung ke Ollama lokal dengan penyimpanan riwayat
              percakapan dan pantauan aktivitas API real-time.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
