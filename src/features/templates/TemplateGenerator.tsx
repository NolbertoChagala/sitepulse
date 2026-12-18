'use client';

import React, { useState, useSyncExternalStore } from 'react';
import { Copy, Check, Send, ClipboardPaste, Trash2 } from 'lucide-react';
import { TicketAssignment } from '@/features/templates/domain/ticket.types';
import { parseRawAssignment } from '@/features/templates/parser/assignment.parser';
import { formatWhatsAppReport } from '@/features/templates/adapters/whatsapp.adapter';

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

export default function TemplateGenerator() {
  const [rawInput, setRawInput] = useState('');
  const [copied, setCopied] = useState(false);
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

  const effectiveTicket: TicketAssignment = {
    ...ticket,
    fecha: ticket.fecha || clientToday,
  };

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

        <div>
          <label className="block text-[11px] text-zinc-400 mb-1">CR / SUCURSAL</label>
          <input
            type="text"
            value={effectiveTicket.cr}
            onChange={(e) => updateField('cr', e.target.value)}
            placeholder="5762 CANCUN PLAZA PORTALES"
            className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-xs font-medium uppercase"
          />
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
      </section>
    </div>
  );
}