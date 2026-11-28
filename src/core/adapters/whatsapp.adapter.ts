import { TicketAssignment } from '../domain/ticket.types';

export function formatWhatsAppReport(ticket: TicketAssignment): string {
  const toUpper = (val?: string) => (val ? val.trim().toUpperCase() : '');

  const lines: string[] = [
    `PROYECTO: *${toUpper(ticket.proyecto)}*`,
    `FECHA: ${toUpper(ticket.fecha)}`,
    `FOLIO: *${toUpper(ticket.folio)}*`,
    `CR: ${toUpper(ticket.cr)}`,
    `INGENIERO: *${toUpper(ticket.ingeniero)}*`,
    `ESTATUS: _*${toUpper(ticket.estatus || 'PENDIENTE DE ESTATUS')}*_`,
  ];

  if (ticket.actividad && ticket.actividad.trim() !== '') {
    lines.push('');
    lines.push(`*ACTIVIDAD*: ${toUpper(ticket.actividad)}`);
  }

  return lines.join('\n');
}