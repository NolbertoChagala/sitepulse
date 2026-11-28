import { TicketAssignment } from '../domain/ticket.types';

const cleanMarkdown = (val: string): string =>
  val.replace(/[*_]/g, '').trim();

export function parseRawAssignment(
  rawText: string,
  defaultEngineer = 'NOLBERTO COTO'
): TicketAssignment {
  const lines = rawText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const extractValue = (prefixRegex: RegExp): string => {
    const line = lines.find((l) => prefixRegex.test(cleanMarkdown(l)));
    if (!line) return '';
    const cleaned = cleanMarkdown(line);
    const colonIndex = cleaned.indexOf(':');
    return colonIndex !== -1 ? cleaned.slice(colonIndex + 1).trim() : '';
  };

  const today = new Date().toLocaleDateString('en-CA', {
    timeZone: 'America/Cancun',
  });

  return {
    proyecto: extractValue(/^PROYECTO\s*:/i) || 'RT26 TH B1',
    fecha: extractValue(/^FECHA\s*:/i) || today,
    folio: extractValue(/^FOLIO\s*:/i),
    cr: extractValue(/^CR\s*:/i),
    ingeniero: extractValue(/^INGENIERO\s*:/i) || defaultEngineer,
    estatus: '',
    horaCita: extractValue(/^HORA DE CITA\s*:/i),
    actividad: extractValue(/^ACTIVIDAD\s*:/i),
    mb: extractValue(/^MB\s*:/i),
    equipo: extractValue(/^EQUIPO\s*:/i),
    marca: extractValue(/^MARCA\s*:/i),
    modelo: extractValue(/^MODELO\s*:/i),
    serie: extractValue(/^SERIE\s*:/i),
    siaf: extractValue(/^SIAF\s*:/i),
    direccion: extractValue(/^DIRECCI[OÓ]N\s*:/i),
  };
}