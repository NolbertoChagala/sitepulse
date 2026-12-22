'use client';

import React, { useEffect, useState } from 'react';
import {
  Clock,
  CheckCircle2,
  Loader2,
  Calendar,
  MapPin,
  Timer,
  Play,
} from 'lucide-react';
import type { ServiceTicket } from './ticket.types';
import {
  listServiceTickets,
  updateTicketStatus,
  updateTicketTimestamps,
} from './ticket.service';

const SLA_MINUTES = 30;

function formatTime(iso: string | null): string {
  if (!iso) return '--:--';
  return new Date(iso).toLocaleTimeString('es-MX', {
    timeZone: 'America/Cancun',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getSlaRemainingLabel(startedAt: string | null, closedAt: string | null): {
  label: string;
  isExpired: boolean;
} {
  if (!startedAt || closedAt) {
    return { label: closedAt ? 'Cerrado' : 'Sin iniciar', isExpired: false };
  }

  const startMs = new Date(startedAt).getTime();
  const elapsedMinutes = Math.floor((Date.now() - startMs) / 60000);
  const remaining = SLA_MINUTES - elapsedMinutes;

  if (remaining <= 0) {
    return { label: `SLA vencido (${Math.abs(remaining)} min)`, isExpired: true };
  }

  return { label: `${remaining} min restantes`, isExpired: false };
}

export function TicketsView() {
  const today = new Date().toLocaleDateString('en-CA', {
    timeZone: 'America/Cancun',
  });

  const [selectedDate, setSelectedDate] = useState(today);
  const [tickets, setTickets] = useState<ServiceTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      try {
        const data = await listServiceTickets(selectedDate || undefined);
        if (isMounted) {
          setTickets(data);
          setErrorMsg(null);
        }
      } catch (err) {
        if (isMounted) {
          setErrorMsg(
            err instanceof Error ? err.message : 'Error al cargar la bitácora.'
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      isMounted = false;
    };
  }, [selectedDate]);

  const handleCloseTicket = async (ticket: ServiceTicket) => {
    try {
      setBusyId(ticket.id);
      const updated = await updateTicketStatus(ticket, 'CERRADO EL DÍA DE HOY');
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo cerrar el ticket.');
    } finally {
      setBusyId(null);
    }
  };

  const handleStartSla = async (ticket: ServiceTicket) => {
    try {
      setBusyId(ticket.id);
      const updated = await updateTicketTimestamps(ticket.id, {
        sla_timer_started_at: new Date().toISOString(),
      });
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo iniciar el SLA.');
    } finally {
      setBusyId(null);
    }
  };

  const openCount = tickets.filter((t) => !t.closed_at).length;
  const closedCount = tickets.filter((t) => Boolean(t.closed_at)).length;

  return (
    <div className="space-y-5">
      {/* Encabezado y filtro por fecha */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">
            Bitácora Diaria y SLA
          </h1>
          <p className="text-xs text-zinc-400">
            Registro de servicios atendidos y ventana de SLA de 30 minutos
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-zinc-400" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              setLoading(true);
              setSelectedDate(e.target.value);
            }}
            className="rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
          />
          {selectedDate && (
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setSelectedDate('');
              }}
              className="rounded-xl bg-zinc-800 hover:bg-zinc-700 px-2.5 py-2 text-xs text-zinc-300 transition"
            >
              Todos
            </button>
          )}
        </div>
      </div>

      {/* Resumen rápido */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-xl bg-zinc-900/70 border border-zinc-800 p-3">
          <p className="text-[11px] text-zinc-400">Total</p>
          <p className="text-lg font-bold text-white">{tickets.length}</p>
        </div>
        <div className="rounded-xl bg-zinc-900/70 border border-zinc-800 p-3">
          <p className="text-[11px] text-amber-400">Abiertos</p>
          <p className="text-lg font-bold text-amber-300">{openCount}</p>
        </div>
        <div className="rounded-xl bg-zinc-900/70 border border-zinc-800 p-3">
          <p className="text-[11px] text-emerald-400">Cerrados</p>
          <p className="text-lg font-bold text-emerald-300">{closedCount}</p>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-xs text-red-400">
          {errorMsg}
        </div>
      )}

      {/* Listado de tickets */}
      {loading ? (
        <div className="flex items-center justify-center py-12 text-zinc-400 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" />
          Cargando bitácora...
        </div>
      ) : tickets.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 text-center space-y-2">
          <Clock className="w-8 h-8 text-zinc-600 mx-auto" />
          <p className="text-sm font-medium text-zinc-300">
            No hay servicios registrados para esta fecha
          </p>
          <p className="text-xs text-zinc-500">
            Guarda un reporte desde la pestaña Reportes para comenzar tu bitácora.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map((ticket) => {
            const sla = getSlaRemainingLabel(
              ticket.sla_timer_started_at,
              ticket.closed_at
            );
            const isClosed = Boolean(ticket.closed_at);

            return (
              <div
                key={ticket.id}
                className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-emerald-400">
                        {ticket.folio}
                      </span>
                      <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] font-medium text-zinc-300">
                        {ticket.project}
                      </span>
                      <span className="text-[10px] text-zinc-500">
                        {ticket.service_date}
                      </span>
                    </div>

                    <p className="text-xs text-zinc-200 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      {ticket.cr_raw}
                    </p>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold shrink-0 border ${
                      isClosed
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : sla.isExpired
                        ? 'bg-red-500/10 text-red-400 border-red-500/30'
                        : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                    }`}
                  >
                    <Timer className="w-3 h-3" />
                    {sla.label}
                  </span>
                </div>

                {ticket.activity && (
                  <p className="text-xs text-zinc-400">
                    <span className="text-zinc-500">Actividad:</span>{' '}
                    {ticket.activity}
                  </p>
                )}

                <div className="rounded-xl bg-zinc-950/70 border border-zinc-800/80 px-3 py-2 text-xs text-zinc-300">
                  {ticket.current_status || 'Sin estatus registrado'}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 pt-1">
                  <div className="flex items-center gap-3">
                    <span>SLA: {formatTime(ticket.sla_timer_started_at)}</span>
                    <span>Llegada: {formatTime(ticket.arrived_at)}</span>
                    <span>Cierre: {formatTime(ticket.closed_at)}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {!isClosed && !ticket.sla_timer_started_at && (
                      <button
                        type="button"
                        disabled={busyId === ticket.id}
                        onClick={() => handleStartSla(ticket)}
                        className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 px-2.5 py-1.5 text-[11px] font-medium text-amber-300 transition"
                      >
                        <Play className="w-3 h-3" />
                        Iniciar SLA
                      </button>
                    )}

                    {!isClosed && (
                      <button
                        type="button"
                        disabled={busyId === ticket.id}
                        onClick={() => handleCloseTicket(ticket)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300 transition"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Cerrar ticket
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
