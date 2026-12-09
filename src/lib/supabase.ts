import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const supabaseAdmin = createClient(
  supabaseUrl,
  supabaseServiceRoleKey || supabaseAnonKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
);

export interface Job {
  id: string;
  title: string;
  department: string;
  location: string;
  type: string;
  salary_range: string | null;
  description: string;
  requirements: string[];
  status: "open" | "closed";
  created_at: string;
}

export interface Application {
  id: string;
  job_id: string;
  candidate_name: string;
  candidate_email: string;
  candidate_phone: string | null;
  linkedin_url: string | null;
  cover_letter: string | null;
  cv_drive_file_id: string | null;
  cv_drive_url: string | null;
  cv_file_name: string | null;
  ai_score: number | null;
  ai_summary: string | null;
  ai_strengths: string[] | null;
  ai_gaps: string[] | null;
  ai_recommendation: "strong_hire" | "hire" | "maybe" | "reject" | null;
  status: "pending" | "reviewing" | "shortlisted" | "rejected" | "hired";
  created_at: string;
  jobs?: Job;
}
