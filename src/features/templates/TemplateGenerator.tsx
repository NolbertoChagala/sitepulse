'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  Copy,
  Check,
  Send,
  ClipboardPaste,
  Trash2,
  MapPin,
  ExternalLink,
  FileText,
  Loader2,
  BookmarkPlus,
} from 'lucide-react';
import { TicketAssignment } from '@/features/templates/domain/ticket.types';
import { parseRawAssignment } from '@/features/templates/parser/assignment.parser';
import { formatWhatsAppReport } from '@/features/templates/adapters/whatsapp.adapter';
import { getBranchByCrCode } from '@/features/branches/branch.service';
import { createServiceTicket } from '@/features/tickets/ticket.service';
import type { Branch } from '@/features/branches/branch.types';

const QUICK_STATUSES = [
  'EN TRÁNSITO A SITIO',
  'EN SITIO VALIDANDO ACCESO',
  'SE NECESITA ENVIAR CORREO DE LA ACTIVIDAD DE LA QUE SE REALIZARÁ PARA PODER TENER ACCESO',
  'EN PROCESO DE ENROLAMIENTO',
  'CERRADO EL DÍA DE HOY',
];

const emptySubscribe = () => () => {};

function useClientToday(): string {
  return useSyncExternalStore(
    emptySubscribe,
    () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Cancun' }),
    () => ''
  );
}

/**
 * Extrae el primer bloque de código CR desde una cadena como
 * "5762 CANCUN PLAZA PORTALES" o "CR 1840 PLAYA DEL CARMEN".
 */
function extractCrCode(crText: string): string {
  const cleaned = crText.trim().toUpperCase().replace(/^CR\s+/, '');
  const match = cleaned.match(/^([A-Z0-9-]+)/);
  return match ? match[1] : '';
}

export default function TemplateGenerator() {
  const [rawInput, setRawInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [savingTicket, setSavingTicket] = useState(false);
  const [savedTicketOk, setSavedTicketOk] = useState(false);
  const [saveTicketError, setSaveTicketError] = useState<string | null>(null);
  const clientToday = useClientToday();

  const [ticket, setTicket] = useState<TicketAssignment>({
    proyecto: '',
    fecha: '',
    folio: '',
    cr: '',
    ingeniero: 'NOLBERTO COTO',
    estatus: '',
    actividad: '',
  });

  const [matchedBranch, setMatchedBranch] = useState<Branch | null>(null);
  const [branchLookupLoading, setBranchLookupLoading] = useState(false);
  const [searchedCr, setSearchedCr] = useState('');

  const effectiveTicket: TicketAssignment = {
    ...ticket,
    fecha: ticket.fecha || clientToday,
  };

  const detectedCrCode = extractCrCode(effectiveTicket.cr);

  useEffect(() => {
    let isMounted = true;

    if (!detectedCrCode) {
      return;
    }

    const timer = setTimeout(async () => {
      if (isMounted) setBranchLookupLoading(true);
      try {
        const result = await getBranchByCrCode(detectedCrCode);
        if (isMounted) {
          setMatchedBranch(result);
          setSearchedCr(detectedCrCode);
        }
      } catch {
        if (isMounted) {
          setMatchedBranch(null);
          setSearchedCr(detectedCrCode);
        }
      } finally {
        if (isMounted) setBranchLookupLoading(false);
      }
    }, 350);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [detectedCrCode]);

  const activeBranch =
    detectedCrCode && searchedCr === detectedCrCode ? matchedBranch : null;
  const showNotFound =
    Boolean(detectedCrCode) &&
    !branchLookupLoading &&
    searchedCr === detectedCrCode &&
    !matchedBranch;

  const handlePasteAndParse = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setRawInput(text);
        const parsed = parseRawAssignment(text, ticket.ingeniero);
        setTicket(parsed);
      }
    } catch {
      if (rawInput.trim()) {
        setTicket(parseRawAssignment(rawInput, ticket.ingeniero));
      }
    }
  };

  const handleManualParse = (text: string) => {
    setRawInput(text);
    if (text.trim()) {
      setTicket(parseRawAssignment(text, ticket.ingeniero));
    }
  };

  const updateField = (field: keyof TicketAssignment, value: string) => {
    setTicket((prev) => ({ ...prev, [field]: value.toUpperCase() }));
  };

  const generatedMessage = formatWhatsAppReport(effectiveTicket);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(generatedMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareWhatsApp = () => {
    const encoded = encodeURIComponent(generatedMessage);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  };

  const handleSaveToBitacora = async () => {
    if (!effectiveTicket.folio.trim() || !effectiveTicket.cr.trim()) {
      setSaveTicketError('Ingresa al menos FOLIO y CR para guardar en bitácora.');
      return;
    }

    try {
      setSavingTicket(true);
      setSaveTicketError(null);
      await createServiceTicket({
        branch_id: activeBranch?.id ?? null,
        project: effectiveTicket.proyecto,
        folio: effectiveTicket.folio,
        cr_raw: effectiveTicket.cr,
        activity: effectiveTicket.actividad || null,
        equipment_meta: {
          mb: effectiveTicket.mb,
          equipo: effectiveTicket.equipo,
          marca: effectiveTicket.marca,
          modelo: effectiveTicket.modelo,
          serie: effectiveTicket.serie,
          siaf: effectiveTicket.siaf,
          direccion: effectiveTicket.direccion,
          horaCita: effectiveTicket.horaCita,
        },
        current_status: effectiveTicket.estatus,
        service_date: effectiveTicket.fecha || undefined,
        start_sla_timer: true,
      });
      setSavedTicketOk(true);
      setTimeout(() => setSavedTicketOk(false), 3000);
    } catch (err) {
      setSaveTicketError(
        err instanceof Error ? err.message : 'No se pudo guardar en bitácora.'
      );
    } finally {
      setSavingTicket(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-4 pb-24 max-w-md mx-auto space-y-5">
      <header className="flex items-center justify-between border-b border-zinc-800 pb-3">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-emerald-400">
            SITIO PULSE
          </h1>
          <p className="text-xs text-zinc-400">Generador de Reportes Field Service</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setRawInput('');
            setMatchedBranch(null);
            setSearchedCr('');
            setSaveTicketError(null);
            setSavedTicketOk(false);
            setTicket((prev) => ({
              ...prev,
              fecha: '',
              folio: '',
              cr: '',
              estatus: '',
              actividad: '',
            }));
          }}
          className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-red-400"
          title="Limpiar campos"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </header>

      {/* Bloque 1: Pegar asignación cruda */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            1. Pegar ficha de asignación
          </label>
          <button
            type="button"
            onClick={handlePasteAndParse}
            className="flex items-center gap-1.5 text-xs bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 px-2.5 py-1 rounded-md font-medium active:scale-95"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            Pegar del portapapeles
          </button>
        </div>
        <textarea
          rows={3}
          value={rawInput}
          onChange={(e) => handleManualParse(e.target.value)}
          placeholder="Pega aquí la ficha completa (PROYECTO, FOLIO, CR, ACTIVIDAD, EQUIPO...)"
          className="w-full rounded-xl bg-zinc-900 border border-zinc-800 p-3 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500"
        />
      </section>

      {/* Bloque 2: Campos editables en Mayúsculas */}
      <section className="space-y-3 bg-zinc-900/60 p-3.5 rounded-xl border border-zinc-800/80">
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">PROYECTO</label>
            <input
              type="text"
              value={effectiveTicket.proyecto}
              onChange={(e) => updateField('proyecto', e.target.value)}
              className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-xs font-medium uppercase"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">FECHA</label>
            <input
              type="text"
              value={effectiveTicket.fecha}
              onChange={(e) => updateField('fecha', e.target.value)}
              className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-xs font-medium uppercase"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">FOLIO</label>
            <input
              type="text"
              value={effectiveTicket.folio}
              onChange={(e) => updateField('folio', e.target.value)}
              placeholder="SCTASK..."
              className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-xs font-medium uppercase"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">INGENIERO</label>
            <input
              type="text"
              value={effectiveTicket.ingeniero}
              onChange={(e) => updateField('ingeniero', e.target.value)}
              className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-xs font-medium uppercase"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">
              CR / SUCURSAL
            </label>
            <input
              type="text"
              value={effectiveTicket.cr}
              onChange={(e) => updateField('cr', e.target.value)}
              placeholder="5762 CANCUN PLAZA PORTALES"
              className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-xs font-medium uppercase"
            />
          </div>

          {/* Lookup automático de sucursal en Supabase */}
          {detectedCrCode && branchLookupLoading && (
            <div className="flex items-center gap-2 text-[11px] text-zinc-400 px-1">
              <Loader2 className="w-3 h-3 animate-spin" />
              Buscando CR {detectedCrCode} en el directorio...
            </div>
          )}

          {activeBranch && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-2.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold text-emerald-400">
                    CR {activeBranch.cr_code} · {activeBranch.client}
                  </p>
                  <p className="text-xs text-zinc-200 leading-snug">
                    {activeBranch.name} ({activeBranch.city})
                  </p>
                </div>
                <a
                  href={activeBranch.maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1.5 text-[11px] font-semibold text-white transition"
                >
                  <MapPin className="w-3 h-3" />
                  Maps
                  <ExternalLink className="w-2.5 h-2.5 opacity-80" />
                </a>
              </div>

              {activeBranch.access_notes && (
                <div className="flex items-start gap-1.5 rounded-lg bg-zinc-950/70 border border-zinc-800/80 p-2">
                  <FileText className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-[11px] text-zinc-300 leading-relaxed">
                    {activeBranch.access_notes}
                  </p>
                </div>
              )}
            </div>
          )}

          {showNotFound && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-[11px] text-zinc-400">
              <span>CR {detectedCrCode} no está registrado aún.</span>
              <Link
                href="/sucursales"
                className="font-semibold text-emerald-400 hover:text-emerald-300 shrink-0"
              >
                Agregar en Sucursales
              </Link>
            </div>
          )}
        </div>

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">
            ACTIVIDAD / USUARIO (Opcional)
          </label>
          <input
            type="text"
            value={effectiveTicket.actividad || ''}
            onChange={(e) => updateField('actividad', e.target.value)}
            placeholder="NOMBRE DEL USUARIO"
            className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-xs font-medium uppercase"
          />
        </div>

        {/* Estatus personalizado + botones rápidos */}
        <div className="space-y-2 pt-1">
          <label className="block text-[11px] font-semibold text-emerald-400">
            ESTATUS (Escribe el tuyo o elige base para editar)
          </label>
          <textarea
            rows={2}
            value={effectiveTicket.estatus}
            onChange={(e) => updateField('estatus', e.target.value)}
            placeholder="ESCRIBE EL ESTATUS AQUÍ..."
            className="w-full rounded-lg bg-zinc-950 border border-emerald-500/40 px-2.5 py-2 text-xs font-medium uppercase focus:outline-none focus:border-emerald-400"
          />
          <div className="flex flex-wrap gap-1.5">
            {QUICK_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => updateField('estatus', status)}
                className="text-[10px] bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-2 py-1 rounded-md border border-zinc-700 text-left active:scale-95"
              >
                {status.length > 34 ? `${status.slice(0, 34)}...` : status}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Bloque 3: Vista previa exacta de WhatsApp */}
      <section className="space-y-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Vista previa WhatsApp (Mayúsculas)
        </span>
        <pre className="whitespace-pre-wrap rounded-xl bg-zinc-900 border border-zinc-800 p-3.5 text-xs font-mono text-emerald-300 leading-relaxed">
          {generatedMessage}
        </pre>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center justify-center gap-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 py-3 text-xs font-bold text-white border border-zinc-700 active:scale-95"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                ¡COPIADO!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                COPIAR TEXTO
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 py-3 text-xs font-bold text-white active:scale-95"
          >
            <Send className="w-4 h-4" />
            ABRIR WHATSAPP
          </button>
        </div>

        {saveTicketError && (
          <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-3 py-2 text-xs text-red-400">
            {saveTicketError}
          </div>
        )}

        <button
          type="button"
          onClick={handleSaveToBitacora}
          disabled={savingTicket}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-emerald-500/40 py-3 text-xs font-bold text-emerald-300 transition active:scale-95 disabled:opacity-60"
        >
          {savingTicket ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              GUARDANDO EN BITÁCORA...
            </>
          ) : savedTicketOk ? (
            <>
              <Check className="w-4 h-4 text-emerald-400" />
              ¡GUARDADO EN BITÁCORA!
            </>
          ) : (
            <>
              <BookmarkPlus className="w-4 h-4" />
              GUARDAR EN BITÁCORA (INICIAR SLA)
            </>
          )}
        </button>
      </section>
    </div>
  );
}
