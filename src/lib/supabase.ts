import { createClient } from '@supabase/supabase-js'

// Production Supabase credentials
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://inpqwwwjjaiqubpblnom.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_0JqEjnDLFT7lDSsYLmnDCg_UvQVnLVo'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Database = {
  // This will be expanded as we define our database schema
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          email: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}
