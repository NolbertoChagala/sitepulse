export interface Branch {
  id: string;
  cr_code: string;
  name: string;
  client: string;
  city: string;
  maps_url: string;
  access_notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface BranchFormValues {
  cr_code: string;
  name: string;
  client: string;
  city: string;
  maps_url: string;
  access_notes: string;
}
