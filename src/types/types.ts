// MaaCare TypeScript type definitions

export type RiskLevel = 'LOW' | 'WATCH' | 'HIGH' | 'CRITICAL';

export interface AshaWorker {
  id: string;
  name: string;
  phone: string;
  village: string;
  district: string;
  created_at: string;
}

export interface Mother {
  id: string;
  name: string;
  phone: string;
  language: string;
  pregnancy_week: number | null;
  due_date: string | null;
  risk_level: RiskLevel;
  latest_summary: string | null;
  latest_ppd_score: number;
  asha_worker_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface PPDScore {
  id: string;
  mother_id: string;
  score: number;
  risk_level: RiskLevel;
  notes: string | null;
  created_at: string;
}

export interface Conversation {
  id: string;
  mother_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface Alert {
  id: string;
  mother_id: string;
  asha_worker_id: string | null;
  risk_level: RiskLevel;
  summary: string;
  is_reviewed: boolean;
  created_at: string;
  // Joined fields
  mothers?: Pick<Mother, 'name' | 'phone'>;
}

export interface AuthState {
  worker: AshaWorker | null;
  token: string | null;
  isAuthenticated: boolean;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string;
}
