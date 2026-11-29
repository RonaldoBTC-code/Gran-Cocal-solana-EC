import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Product {
  id: string;
  name: string;
  description?: string | null;
  category: string;
  price_usd: number;
  available: boolean;
  image_url?: string | null;
}

export interface LoyaltyCard {
  wallet_address: string;
  stamps: number;
  total_spent_usd: number;
  rewards_claimed?: number;
  updated_at?: string;
}

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price_usd: number;
  line_total_usd: number;
}

export interface OrderRecord {
  id?: string;
  customer_wallet: string;
  items: OrderItem[];
  total_usd: number;
  total_sol: number;
  tx_signature: string;
  status: string;
  created_at?: string;
}