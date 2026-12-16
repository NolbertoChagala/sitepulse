'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  FileText,
  MapPin,
  Clock,
  LogOut,
  Wrench,
} from 'lucide-react';
import { createClient } from '@/core/supabase/client';

const NAV_ITEMS = [
  { href: '/', label: 'Reportes', icon: FileText },
  { href: '/sucursales', label: 'Sucursales CR', icon: MapPin },
  { href: '/bitacora', label: 'Bitácora', icon: Clock },
];

interface AppShellProps {
  userEmail: string;
  children: React.ReactNode;
}

export function AppShell({ userEmail, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col md:flex-row">
      {/* Sidebar Escritorio (PC) */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-zinc-900/70 border-r border-zinc-800 p-4 justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2 pt-1">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <span className="block text-sm font-bold tracking-tight text-white">
                SITEPULSE
              </span>
              <span className="block text-[11px] text-zinc-400">
                Field Service Ops
              </span>
            </div>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-zinc-800 pt-3 space-y-2">
          <p className="px-2 text-[11px] text-zinc-500 truncate">{userEmail}</p>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-red-400 hover:bg-zinc-800/60 transition"
          >
            <LogOut className="w-4 h-4" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Header superior solo Móvil */}
      <header className="md:hidden sticky top-0 z-20 bg-zinc-950/90 backdrop-blur border-b border-zinc-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Wrench className="w-4 h-4 text-emerald-400" />
          <span className="text-sm font-bold tracking-tight text-white">
            SITEPULSE
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400"
          title="Cerrar sesión"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </header>

      {/* Contenido Principal (Móvil + PC) */}
      <main className="flex-1 md:pl-64 pb-20 md:pb-8">
        <div className="max-w-5xl mx-auto p-4 md:p-6">{children}</div>
      </main>

      {/* Barra de Navegación Inferior solo Móvil */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-zinc-900/95 backdrop-blur border-t border-zinc-800 grid grid-cols-3 py-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium ${
                isActive ? 'text-emerald-400' : 'text-zinc-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}