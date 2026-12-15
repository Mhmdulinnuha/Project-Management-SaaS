"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Activity,
  Bot,
  Cpu,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  X,
} from "lucide-react";

import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

interface AppShellProps {
  children: ReactNode;
}

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/agents", label: "AI Agents", icon: Bot },
  { href: "/chat", label: "AI Chat", icon: MessageSquare },
  { href: "/monitoring", label: "API Monitoring", icon: Activity },
];

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string>("");
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const supabase = getSupabaseClient();

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active) return;
      if (!session) {
        router.replace("/login");
        return;
      }
      setUserEmail(session.user.email || "");
      setCheckingAuth(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        router.replace("/login");
      } else {
        setUserEmail(session.user.email || "");
        setCheckingAuth(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  const handleLogout = async () => {
    const supabase = getSupabaseClient();
    await supabase.auth.signOut();
    router.replace("/login");
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090d16]">
        <div className="flex items-center gap-3 text-slate-300">
          <Cpu className="h-5 w-5 animate-spin text-orange-400" />
          <span>Memverifikasi sesi AgentFlow...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#090d16] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 flex-col border-r border-slate-800/80 bg-[#0d1322] md:flex">
        <div className="flex items-center gap-2.5 border-b border-slate-800/80 px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500/15 text-orange-400 ring-1 ring-orange-500/30">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-white">
              AgentFlow Rust
            </p>
            <p className="text-[11px] text-slate-400">Axum • Supabase • Ollama</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-orange-500/15 text-orange-300 ring-1 ring-orange-500/30"
                    : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-4">
          <p className="truncate text-xs text-slate-400" title={userEmail}>
            {userEmail || "Pengguna"}
          </p>
          <button
            onClick={handleLogout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700/80 bg-slate-800/50 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col">
        {/* Mobile Header */}
        <header className="flex items-center justify-between border-b border-slate-800/80 bg-[#0d1322] px-4 py-3 md:hidden">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-orange-400" />
            <span className="font-semibold text-white">AgentFlow Rust</span>
          </div>
          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="rounded-lg p-2 text-slate-300 hover:bg-slate-800"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </header>

        {mobileMenuOpen && (
          <div className="border-b border-slate-800 bg-[#0d1322] px-4 py-3 md:hidden">
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
                      active
                        ? "bg-orange-500/15 text-orange-300"
                        : "text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-red-300 hover:bg-red-500/10"
              >
                <LogOut className="h-4 w-4" />
                Keluar
              </button>
            </nav>
          </div>
        )}

        {!isSupabaseConfigured && (
          <div className="border-b border-amber-500/30 bg-amber-500/10 px-6 py-2.5 text-xs text-amber-200">
            Konfigurasi <code>frontend/.env.local</code> belum diisi dengan URL
            dan Anon Key Supabase Anda.
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
