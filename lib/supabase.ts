import { createClient } from '@supabase/supabase-js';

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          phone: string | null;
          created_at: string | null;
          updated_at: string | null;
          life_goals: string | null;
          partner_id: string | null;
          username: string | null;
          display_name: string | null;
          nickname: string | null;
          user_display_name: string | null;
        };
        Insert: {
          id: string;
          phone?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
          life_goals?: string | null;
          partner_id?: string | null;
          username?: string | null;
          display_name?: string | null;
          nickname?: string | null;
          user_display_name?: string | null;
        };
        Update: {
          id?: string;
          phone?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
          life_goals?: string | null;
          partner_id?: string | null;
          username?: string | null;
          display_name?: string | null;
          nickname?: string | null;
          user_display_name?: string | null;
        };
      };
      user_values: {
        Row: {
          id: string;
          user_id: string;
          value_key: string;
          value_label: string;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          value_key: string;
          value_label: string;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          value_key?: string;
          value_label?: string;
          created_at?: string | null;
        };
      };
      matching_codes: {
        Row: {
          id: string;
          code: string;
          creator_id: string;
          used_by: string | null;
          is_used: boolean;
          expires_at: string | null;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          code: string;
          creator_id: string;
          used_by?: string | null;
          is_used?: boolean;
          expires_at?: string | null;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          code?: string;
          creator_id?: string;
          used_by?: string | null;
          is_used?: boolean;
          expires_at?: string | null;
          created_at?: string | null;
        };
      };
      couples: {
        Row: {
          id: string;
          user1_id: string;
          user2_id: string;
          matched_at: string | null;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          user1_id: string;
          user2_id: string;
          matched_at?: string | null;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          user1_id?: string;
          user2_id?: string;
          matched_at?: string | null;
          created_at?: string | null;
        };
      };
      messages: {
        Row: {
          id: string;
          couple_id: string;
          sender_id: string;
          content: string;
          is_read: boolean;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          couple_id: string;
          sender_id: string;
          content: string;
          is_read?: boolean;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          couple_id?: string;
          sender_id?: string;
          content?: string;
          is_read?: boolean;
          created_at?: string | null;
        };
      };
      discussion_topics: {
        Row: {
          id: string;
          title: string;
          description: string;
          category: string;
          created_by: string;
          couple_id: string;
          is_completed: boolean;
          last_discussed: string | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          title: string;
          description: string;
          category?: string;
          created_by: string;
          couple_id: string;
          is_completed?: boolean;
          last_discussed?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string;
          category?: string;
          created_by?: string;
          couple_id?: string;
          is_completed?: boolean;
          last_discussed?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
      };
      topic_chats: {
        Row: {
          id: string;
          topic_id: string;
          couple_id: string;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          topic_id: string;
          couple_id: string;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          topic_id?: string;
          couple_id?: string;
          created_at?: string | null;
          updated_at?: string | null;
        };
      };
      topic_chat_messages: {
        Row: {
          id: string;
          topic_chat_id: string;
          sender_id: string;
          content: string;
          is_read: boolean;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          topic_chat_id: string;
          sender_id: string;
          content: string;
          is_read?: boolean;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          topic_chat_id?: string;
          sender_id?: string;
          content?: string;
          is_read?: boolean;
          created_at?: string | null;
        };
      };
    };
  };
};

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://fyqookixkkxbvczhicyz.supabase.co';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ5cW9va2l4a2t4YnZjemhpY3l6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQzNjM3NjEsImV4cCI6MjA2OTkzOTc2MX0.CEQo_5D7SCAlwxx5iH1cAzd4P2xN0E8MJBMyoplsxuo';

console.log('🔧 Supabase設定確認:', {
  url: supabaseUrl ? `${supabaseUrl.substring(0, 20)}...` : '❌ 未設定',
  key: supabaseAnonKey ? `${supabaseAnonKey.substring(0, 20)}...` : '❌ 未設定'
});

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false
  }
});