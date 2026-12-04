// Generated from the Supabase schema (Supabase MCP `generate_typescript_types`).
// Regenerate after every migration; do not edit by hand.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      agenda_days: {
        Row: {
          created_at: string
          day_date: string
          id: string
          is_published: boolean
          label: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          day_date: string
          id?: string
          is_published?: boolean
          label?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          day_date?: string
          id?: string
          is_published?: boolean
          label?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      event_settings: {
        Row: {
          city: string
          contact_email: string
          created_at: string
          ends_at: string | null
          event_name: string
          facebook_url: string
          hackathon_closed_message: string
          hackathon_open: boolean
          hero_eyebrow: string
          hero_image: Json | null
          hero_text: string
          id: number
          instagram_url: string
          linkedin_url: string
          organisers: Json
          privacy_policy_url: string
          registration_closed_message: string
          registration_note: string
          registration_open: boolean
          starts_at: string | null
          timezone: string
          updated_at: string
          venue_address: string
          venue_map_url: string
          venue_name: string
        }
        Insert: {
          city?: string
          contact_email?: string
          created_at?: string
          ends_at?: string | null
          event_name?: string
          facebook_url?: string
          hackathon_closed_message?: string
          hackathon_open?: boolean
          hero_eyebrow?: string
          hero_image?: Json | null
          hero_text?: string
          id?: number
          instagram_url?: string
          linkedin_url?: string
          organisers?: Json
          privacy_policy_url?: string
          registration_closed_message?: string
          registration_note?: string
          registration_open?: boolean
          starts_at?: string | null
          timezone?: string
          updated_at?: string
          venue_address?: string
          venue_map_url?: string
          venue_name?: string
        }
        Update: {
          city?: string
          contact_email?: string
          created_at?: string
          ends_at?: string | null
          event_name?: string
          facebook_url?: string
          hackathon_closed_message?: string
          hackathon_open?: boolean
          hero_eyebrow?: string
          hero_image?: Json | null
          hero_text?: string
          id?: number
          instagram_url?: string
          linkedin_url?: string
          organisers?: Json
          privacy_policy_url?: string
          registration_closed_message?: string
          registration_note?: string
          registration_open?: boolean
          starts_at?: string | null
          timezone?: string
          updated_at?: string
          venue_address?: string
          venue_map_url?: string
          venue_name?: string
        }
        Relationships: []
      }
      faqs: {
        Row: {
          answer: string
          category: string
          created_at: string
          id: string
          is_published: boolean
          question: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          answer: string
          category?: string
          created_at?: string
          id?: string
          is_published?: boolean
          question: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          answer?: string
          category?: string
          created_at?: string
          id?: string
          is_published?: boolean
          question?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      gallery_photos: {
        Row: {
          caption: string
          created_at: string
          id: string
          image: Json
          is_published: boolean
          sort_order: number
          updated_at: string
        }
        Insert: {
          caption?: string
          created_at?: string
          id?: string
          image: Json
          is_published?: boolean
          sort_order?: number
          updated_at?: string
        }
        Update: {
          caption?: string
          created_at?: string
          id?: string
          image?: Json
          is_published?: boolean
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      hackathon_applications: {
        Row: {
          city: string
          consent: boolean
          created_at: string
          email: string
          full_name: string
          honeypot: string | null
          id: string
          motivation: string
          organisation: string
          team_name: string
        }
        Insert: {
          city: string
          consent: boolean
          created_at?: string
          email: string
          full_name: string
          honeypot?: string | null
          id?: string
          motivation?: string
          organisation: string
          team_name?: string
        }
        Update: {
          city?: string
          consent?: boolean
          created_at?: string
          email?: string
          full_name?: string
          honeypot?: string | null
          id?: string
          motivation?: string
          organisation?: string
          team_name?: string
        }
        Relationships: []
      }
      hackathon_items: {
        Row: {
          created_at: string
          description: string
          id: string
          image: Json | null
          is_published: boolean
          kind: string
          sort_order: number
          subtitle: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string
          id?: string
          image?: Json | null
          is_published?: boolean
          kind: string
          sort_order?: number
          subtitle?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          image?: Json | null
          is_published?: boolean
          kind?: string
          sort_order?: number
          subtitle?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      key_figures: {
        Row: {
          context: string
          created_at: string
          id: string
          is_published: boolean
          label: string
          sort_order: number
          updated_at: string
          value: string
        }
        Insert: {
          context?: string
          created_at?: string
          id?: string
          is_published?: boolean
          label: string
          sort_order?: number
          updated_at?: string
          value: string
        }
        Update: {
          context?: string
          created_at?: string
          id?: string
          is_published?: boolean
          label?: string
          sort_order?: number
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      page_texts: {
        Row: {
          body: string
          created_at: string
          eyebrow: string
          id: string
          image: Json | null
          is_published: boolean
          key: string
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          body?: string
          created_at?: string
          eyebrow?: string
          id?: string
          image?: Json | null
          is_published?: boolean
          key: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          eyebrow?: string
          id?: string
          image?: Json | null
          is_published?: boolean
          key?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      partner_inquiries: {
        Row: {
          company: string
          contact_name: string
          created_at: string
          email: string
          honeypot: string | null
          id: string
          message: string
          package_interest: string
          phone: string
        }
        Insert: {
          company: string
          contact_name: string
          created_at?: string
          email: string
          honeypot?: string | null
          id?: string
          message: string
          package_interest?: string
          phone?: string
        }
        Update: {
          company?: string
          contact_name?: string
          created_at?: string
          email?: string
          honeypot?: string | null
          id?: string
          message?: string
          package_interest?: string
          phone?: string
        }
        Relationships: []
      }
      partners: {
        Row: {
          created_at: string
          description: string
          id: string
          is_published: boolean
          linkedin_url: string
          logo: Json | null
          name: string
          slug: string
          sort_order: number
          tier: string
          updated_at: string
          website_url: string
        }
        Insert: {
          created_at?: string
          description?: string
          id?: string
          is_published?: boolean
          linkedin_url?: string
          logo?: Json | null
          name: string
          slug: string
          sort_order?: number
          tier?: string
          updated_at?: string
          website_url?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          is_published?: boolean
          linkedin_url?: string
          logo?: Json | null
          name?: string
          slug?: string
          sort_order?: number
          tier?: string
          updated_at?: string
          website_url?: string
        }
        Relationships: []
      }
      partnership_packages: {
        Row: {
          benefits: string[]
          created_at: string
          id: string
          is_highlighted: boolean
          is_published: boolean
          name: string
          price_label: string
          sort_order: number
          summary: string
          updated_at: string
        }
        Insert: {
          benefits?: string[]
          created_at?: string
          id?: string
          is_highlighted?: boolean
          is_published?: boolean
          name: string
          price_label?: string
          sort_order?: number
          summary?: string
          updated_at?: string
        }
        Update: {
          benefits?: string[]
          created_at?: string
          id?: string
          is_highlighted?: boolean
          is_published?: boolean
          name?: string
          price_label?: string
          sort_order?: number
          summary?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          role: Database["public"]["Enums"]["app_role"] | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          email?: string
          full_name?: string
          id: string
          role?: Database["public"]["Enums"]["app_role"] | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"] | null
          updated_at?: string
        }
        Relationships: []
      }
      registrations: {
        Row: {
          city: string
          consent: boolean
          created_at: string
          email: string
          full_name: string
          honeypot: string | null
          id: string
          organisation: string
        }
        Insert: {
          city: string
          consent: boolean
          created_at?: string
          email: string
          full_name: string
          honeypot?: string | null
          id?: string
          organisation: string
        }
        Update: {
          city?: string
          consent?: boolean
          created_at?: string
          email?: string
          full_name?: string
          honeypot?: string | null
          id?: string
          organisation?: string
        }
        Relationships: []
      }
      session_speakers: {
        Row: {
          session_id: string
          sort_order: number
          speaker_id: string
        }
        Insert: {
          session_id: string
          sort_order?: number
          speaker_id: string
        }
        Update: {
          session_id?: string
          sort_order?: number
          speaker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_speakers_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_speakers_speaker_id_fkey"
            columns: ["speaker_id"]
            isOneToOne: false
            referencedRelation: "speakers"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          created_at: string
          day_id: string
          description: string
          end_time: string | null
          id: string
          is_published: boolean
          room: string
          session_type: string
          sort_order: number
          start_time: string
          title: string
          track_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          day_id: string
          description?: string
          end_time?: string | null
          id?: string
          is_published?: boolean
          room?: string
          session_type?: string
          sort_order?: number
          start_time: string
          title: string
          track_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          day_id?: string
          description?: string
          end_time?: string | null
          id?: string
          is_published?: boolean
          room?: string
          session_type?: string
          sort_order?: number
          start_time?: string
          title?: string
          track_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sessions_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "agenda_days"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_track_id_fkey"
            columns: ["track_id"]
            isOneToOne: false
            referencedRelation: "tracks"
            referencedColumns: ["id"]
          },
        ]
      }
      speakers: {
        Row: {
          bio: string
          created_at: string
          id: string
          instagram_url: string
          is_published: boolean
          linkedin_url: string
          name: string
          organisation: string
          organisation_logo: Json | null
          photo: Json | null
          role: string
          slug: string
          sort_order: number
          updated_at: string
          website_url: string
        }
        Insert: {
          bio?: string
          created_at?: string
          id?: string
          instagram_url?: string
          is_published?: boolean
          linkedin_url?: string
          name: string
          organisation?: string
          organisation_logo?: Json | null
          photo?: Json | null
          role?: string
          slug: string
          sort_order?: number
          updated_at?: string
          website_url?: string
        }
        Update: {
          bio?: string
          created_at?: string
          id?: string
          instagram_url?: string
          is_published?: boolean
          linkedin_url?: string
          name?: string
          organisation?: string
          organisation_logo?: Json | null
          photo?: Json | null
          role?: string
          slug?: string
          sort_order?: number
          updated_at?: string
          website_url?: string
        }
        Relationships: []
      }
      testimonials: {
        Row: {
          author_name: string
          author_role: string
          created_at: string
          id: string
          is_published: boolean
          organisation: string
          photo: Json | null
          quote: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          author_name: string
          author_role?: string
          created_at?: string
          id?: string
          is_published?: boolean
          organisation?: string
          photo?: Json | null
          quote: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          author_name?: string
          author_role?: string
          created_at?: string
          id?: string
          is_published?: boolean
          organisation?: string
          photo?: Json | null
          quote?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      tracks: {
        Row: {
          created_at: string
          description: string
          id: string
          is_published: boolean
          name: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string
          id?: string
          is_published?: boolean
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          is_published?: boolean
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      reorder_items: {
        Args: { ordered_ids: string[]; target_table: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "editor"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "editor"],
    },
  },
} as const
