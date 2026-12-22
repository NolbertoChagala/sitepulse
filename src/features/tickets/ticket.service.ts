import { createClient } from '@/lib/supabase/client';
import type {
  CreateServiceTicketInput,
  ServiceTicket,
  StatusHistoryEntry,
} from './ticket.types';

export async function listServiceTickets(
  serviceDate?: string
): Promise<ServiceTicket[]> {
  const supabase = createClient();

  let query = supabase
    .from('service_tickets')
    .select('*')
    .order('created_at', { ascending: false });

  if (serviceDate) {
    query = query.eq('service_date', serviceDate);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Error al cargar la bitácora: ${error.message}`);
  }

  return (data ?? []) as ServiceTicket[];
}

export async function createServiceTicket(
  input: CreateServiceTicketInput
): Promise<ServiceTicket> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Sesión no activa.');
  }

  const now = new Date().toISOString();
  const normalizedStatus = input.current_status.trim().toUpperCase();
  const initialHistory: StatusHistoryEntry[] = normalizedStatus
    ? [{ status: normalizedStatus, at: now }]
    : [];

  const payload = {
    user_id: user.id,
    branch_id: input.branch_id ?? null,
    project: input.project.trim().toUpperCase() || 'RT26 TH B1',
    folio: input.folio.trim().toUpperCase(),
    cr_raw: input.cr_raw.trim().toUpperCase(),
    activity: input.activity?.trim().toUpperCase() || null,
    equipment_meta: input.equipment_meta ?? {},
    current_status: normalizedStatus,
    status_history: initialHistory,
    sla_timer_started_at: input.start_sla_timer ? now : null,
    service_date:
      input.service_date ||
      new Date().toLocaleDateString('en-CA', { timeZone: 'America/Cancun' }),
  };

  const { data, error } = await supabase
    .from('service_tickets')
    .insert(payload)
    .select()
    .single();

  if (error) {
    throw new Error(`Error al guardar el ticket en bitácora: ${error.message}`);
  }

  return data as ServiceTicket;
}

export async function updateTicketStatus(
  ticket: ServiceTicket,
  newStatus: string
): Promise<ServiceTicket> {
  const supabase = createClient();
  const now = new Date().toISOString();
  const normalized = newStatus.trim().toUpperCase();

  const updatedHistory: StatusHistoryEntry[] = [
    ...(Array.isArray(ticket.status_history) ? ticket.status_history : []),
    { status: normalized, at: now },
  ];

  const isClosed = normalized.includes('CERRADO');
  const isTransit = normalized.includes('TRÁNSITO') || normalized.includes('TRANSITO');
  const isArrived = normalized.includes('EN SITIO');

  const updates: Record<string, unknown> = {
    current_status: normalized,
    status_history: updatedHistory,
    updated_at: now,
  };

  if (isTransit && !ticket.transit_started_at) {
    updates.transit_started_at = now;
  }
  if (isArrived && !ticket.arrived_at) {
    updates.arrived_at = now;
  }
  if (isClosed) {
    updates.closed_at = now;
  }

  const { data, error } = await supabase
    .from('service_tickets')
    .update(updates)
    .eq('id', ticket.id)
    .select()
    .single();

  if (error) {
    throw new Error(`Error al actualizar estatus: ${error.message}`);
  }

  return data as ServiceTicket;
}

export async function updateTicketTimestamps(
  id: string,
  fields: Partial<
    Pick<
      ServiceTicket,
      | 'sla_timer_started_at'
      | 'transit_started_at'
      | 'arrived_at'
      | 'closed_at'
      | 'waiting_minutes'
    >
  >
): Promise<ServiceTicket> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('service_tickets')
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`Error al actualizar tiempos: ${error.message}`);
  }

  return data as ServiceTicket;
}
