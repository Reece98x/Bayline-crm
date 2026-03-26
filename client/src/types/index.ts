export interface Lead {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  source: 'facebook_ad' | 'website' | 'referral' | 'google' | 'manual' | string;
  status: 'new' | 'contacted' | 'quote_sent' | 'won' | 'lost';
  notes?: string;
  channel: 'whatsapp' | 'email' | 'messenger' | 'sms' | 'phone';
  facebook_ad_id?: string;
  created_at: string;
  updated_at: string;
  communications?: Communication[];
}

export interface Contact {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  company?: string;
  notes?: string;
  tags: string | string[];
  created_at: string;
  updated_at: string;
  jobs_count?: number;
  total_spent?: number;
  jobs?: Job[];
  quotes?: Quote[];
  communications?: Communication[];
}

export interface Job {
  id: string;
  contact_id?: string;
  contact_name?: string;
  contact_phone?: string;
  contact_email?: string;
  contact_address?: string;
  title: string;
  description?: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'invoiced';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  scheduled_date?: string;
  completed_date?: string;
  total_value: number;
  notes?: string;
  created_at: string;
  updated_at: string;
  quotes?: Quote[];
}

export interface QuoteItem {
  id: string;
  name: string;
  description?: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface Quote {
  id: string;
  contact_id?: string;
  contact_name?: string;
  contact_email?: string;
  contact_phone?: string;
  contact_address?: string;
  job_id?: string;
  quote_number: string;
  status: 'draft' | 'sent' | 'accepted' | 'declined';
  items_json: string;
  subtotal: number;
  vat: number;
  total: number;
  notes?: string;
  valid_until?: string;
  created_at: string;
  updated_at: string;
}

export interface Communication {
  id: string;
  lead_id?: string;
  contact_id?: string;
  lead_name?: string;
  contact_name?: string;
  lead_phone?: string;
  contact_phone?: string;
  channel: 'whatsapp' | 'email' | 'messenger' | 'sms' | 'phone' | 'voice';
  direction: 'inbound' | 'outbound';
  message: string;
  status: 'sent' | 'delivered' | 'read' | 'failed';
  timestamp: string;
  metadata_json: string;
}

export interface PriceItem {
  id: string;
  category: string;
  name: string;
  description?: string;
  unit: string;
  price: number;
  vat_applicable: number;
  is_active: number;
  sort_order: number;
}

export interface DashboardStats {
  totalLeads: number;
  newLeads: number;
  wonLeads: number;
  lostLeads: number;
  conversionRate: number;
  jobsThisWeek: number;
  quotedValue: number;
  totalContacts: number;
  totalJobs: number;
  revenueCompleted: number;
}

export interface DashboardData {
  stats: DashboardStats;
  recentLeads: Lead[];
  upcomingJobs: Job[];
  leadsBySource: { source: string; count: number }[];
  leadsByChannel: { channel: string; count: number }[];
}
