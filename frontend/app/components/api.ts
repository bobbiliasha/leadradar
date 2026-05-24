import axios from "axios";
import { createClient } from "@supabase/supabase-js";

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
export const supabaseClient = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "http://localhost:54321",
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "dev-anon-key"
);

export const api = axios.create({ baseURL: API_URL });

export async function authHeaders() {
  const { data } = await supabaseClient.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export type Lead = {
  id: string;
  search_id?: string;
  platform: string;
  username?: string;
  post_title?: string;
  post_content?: string;
  post_url?: string;
  subreddit?: string;
  posted_at?: string;
  buying_intent_score: number;
  urgency_score: number;
  budget_signal_score: number;
  overall_score: number;
  intent_type?: string;
  one_line_summary?: string;
  budget_mentioned?: string;
  dm_opener?: string;
};

export function emitToast(message: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("leadradar-toast", { detail: message }));
  }
}

