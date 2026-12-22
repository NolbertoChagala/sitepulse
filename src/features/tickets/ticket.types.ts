export interface StatusHistoryEntry {
  status: string;
  at: string;
}

export interface ServiceTicket {
  id: string;
  user_id: string;
  branch_id: string | null;
  project: string;
  folio: string;
  cr_raw: string;
  activity: string | null;
  equipment_meta: Record<string, string | undefined>;
  current_status: string;
  status_history: StatusHistoryEntry[];
  sla_timer_started_at: string | null;
  transit_started_at: string | null;
  arrived_at: string | null;
  closed_at: string | null;
  waiting_minutes: number;
  service_date: string;
  created_at: string;
  updated_at: string;
}

export interface CreateServiceTicketInput {
  branch_id?: string | null;
  project: string;
  folio: string;
  cr_raw: string;
  activity?: string | null;
  equipment_meta?: Record<string, string | undefined>;
  current_status: string;
  service_date?: string;
  start_sla_timer?: boolean;
}
