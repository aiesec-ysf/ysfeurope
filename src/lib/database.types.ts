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
      admin_invites: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          invited_by: string | null
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          invited_by?: string | null
          role?: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          invited_by?: string | null
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: []
      }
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
        ComputedFields: never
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
      content_history: {
        Row: {
          action: string
          changed_at: string
          changed_by: string | null
          id: number
          new_data: Json | null
          old_data: Json | null
          row_id: string
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          changed_at?: string
          changed_by?: string | null
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          row_id: string
          table_name: string
        }
        Update: {
          action?: string
          changed_at?: string
          changed_by?: string | null
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          row_id?: string
          table_name?: string
        }
        Relationships: []
      }
      content_version: {
        Row: {
          changed_at: string
          id: number
          registration_full: boolean
          version: number
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          id?: number
          registration_full?: boolean
          version?: number
        }
        Update: {
          changed_at?: string
          id?: number
          registration_full?: boolean
          version?: number
        }
        Relationships: []
      }
      cookie_items: {
        Row: {
          category: string
          created_at: string
          duration: string
          id: string
          is_published: boolean
          name: string
          provider: string
          purpose: string
          sort_order: number
          storage: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          duration?: string
          id?: string
          is_published?: boolean
          name: string
          provider?: string
          purpose?: string
          sort_order?: number
          storage?: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          duration?: string
          id?: string
          is_published?: boolean
          name?: string
          provider?: string
          purpose?: string
          sort_order?: number
          storage?: string
          updated_at?: string
        }
        Relationships: []
      }
      event_settings: {
        Row: {
          announcement_enabled: boolean
          announcement_link: string
          announcement_text: string
          capacity: number | null
          city: string
          consent_policy_version: number
          consent_reprompt_months: number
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
          max_age: number
          min_age: number
          og_image: Json | null
          organisers: NonNullable<Json>
          privacy_policy_url: string
          registration_closed_message: string
          registration_note: string
          registration_open: boolean
          seo_description: string
          site_name: string
          starts_at: string | null
          timezone: string
          updated_at: string
          venue_address: string
          venue_map_url: string
          venue_name: string
          waitlist_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          announcement_enabled?: boolean
          announcement_link?: string
          announcement_text?: string
          capacity?: number | null
          city?: string
          consent_policy_version?: number
          consent_reprompt_months?: number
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
          max_age?: number
          min_age?: number
          og_image?: Json | null
          organisers?: NonNullable<Json>
          privacy_policy_url?: string
          registration_closed_message?: string
          registration_note?: string
          registration_open?: boolean
          seo_description?: string
          site_name?: string
          starts_at?: string | null
          timezone?: string
          updated_at?: string
          venue_address?: string
          venue_map_url?: string
          venue_name?: string
          waitlist_enabled?: boolean
        }
        Update: {
          announcement_enabled?: boolean
          announcement_link?: string
          announcement_text?: string
          capacity?: number | null
          city?: string
          consent_policy_version?: number
          consent_reprompt_months?: number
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
          max_age?: number
          min_age?: number
          og_image?: Json | null
          organisers?: NonNullable<Json>
          privacy_policy_url?: string
          registration_closed_message?: string
          registration_note?: string
          registration_open?: boolean
          seo_description?: string
          site_name?: string
          starts_at?: string | null
          timezone?: string
          updated_at?: string
          venue_address?: string
          venue_map_url?: string
          venue_name?: string
          waitlist_enabled?: boolean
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
        ComputedFields: never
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
          image: NonNullable<Json>
          is_published: boolean
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          caption?: string
          created_at?: string
          id?: string
          image: NonNullable<Json>
          is_published?: boolean
          sort_order?: number
          updated_at?: string
        }
        Update: {
          caption?: string
          created_at?: string
          id?: string
          image?: NonNullable<Json>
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
      nav_links: {
        Row: {
          created_at: string
          href: string
          id: string
          is_published: boolean
          label: string
          menu: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          href: string
          id?: string
          is_published?: boolean
          label: string
          menu: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          href?: string
          id?: string
          is_published?: boolean
          label?: string
          menu?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      page_texts: {
        Row: {
          body: string
          created_at: string
          data: NonNullable<Json>
          eyebrow: string
          id: string
          image: Json | null
          is_published: boolean
          key: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          data?: NonNullable<Json>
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
          data?: NonNullable<Json>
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
          admin_notes: string
          company: string
          consent: boolean
          consent_policy_version: number | null
          consent_timestamp: string | null
          contact_name: string
          created_at: string
          email: string
          honeypot: string | null
          id: string
          message: string
          package_interest: string
          phone: string
          read_at: string | null
          referrer_domain: string
          status: string
          status_changed_at: string | null
          updated_at: string
          utm_campaign: string
          utm_medium: string
          utm_source: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string
          company: string
          consent: boolean
          consent_policy_version?: number | null
          consent_timestamp?: string | null
          contact_name: string
          created_at?: string
          email: string
          honeypot?: string | null
          id?: string
          message: string
          package_interest?: string
          phone?: string
          read_at?: string | null
          referrer_domain?: string
          status?: string
          status_changed_at?: string | null
          updated_at?: string
          utm_campaign?: string
          utm_medium?: string
          utm_source?: string
        }
        Update: {
          admin_notes?: string
          company?: string
          consent?: boolean
          consent_policy_version?: number | null
          consent_timestamp?: string | null
          contact_name?: string
          created_at?: string
          email?: string
          honeypot?: string | null
          id?: string
          message?: string
          package_interest?: string
          phone?: string
          read_at?: string | null
          referrer_domain?: string
          status?: string
          status_changed_at?: string | null
          updated_at?: string
          utm_campaign?: string
          utm_medium?: string
          utm_source?: string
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
          accessibility_needs: string
          admin_notes: string
          checked_in_at: string | null
          city: string
          consent: boolean
          consent_policy_version: number | null
          consent_timestamp: string | null
          country: string
          created_at: string
          date_of_birth: string
          dietary_needs: string
          email: string
          full_name: string
          heard_from: string
          honeypot: string | null
          id: string
          occupation: string
          organisation: string
          participation: string
          referrer_domain: string
          status: string
          status_changed_at: string | null
          team_name: string
          updated_at: string
          utm_campaign: string
          utm_medium: string
          utm_source: string
        }
        ComputedFields: never
        Insert: {
          accessibility_needs?: string
          admin_notes?: string
          checked_in_at?: string | null
          city: string
          consent: boolean
          consent_policy_version?: number | null
          consent_timestamp?: string | null
          country: string
          created_at?: string
          date_of_birth: string
          dietary_needs?: string
          email: string
          full_name: string
          heard_from?: string
          honeypot?: string | null
          id?: string
          occupation: string
          organisation: string
          participation: string
          referrer_domain?: string
          status?: string
          status_changed_at?: string | null
          team_name?: string
          updated_at?: string
          utm_campaign?: string
          utm_medium?: string
          utm_source?: string
        }
        Update: {
          accessibility_needs?: string
          admin_notes?: string
          checked_in_at?: string | null
          city?: string
          consent?: boolean
          consent_policy_version?: number | null
          consent_timestamp?: string | null
          country?: string
          created_at?: string
          date_of_birth?: string
          dietary_needs?: string
          email?: string
          full_name?: string
          heard_from?: string
          honeypot?: string | null
          id?: string
          occupation?: string
          organisation?: string
          participation?: string
          referrer_domain?: string
          status?: string
          status_changed_at?: string | null
          team_name?: string
          updated_at?: string
          utm_campaign?: string
          utm_medium?: string
          utm_source?: string
        }
        Relationships: []
      }
      session_speakers: {
        Row: {
          session_id: string
          sort_order: number
          speaker_id: string
        }
        ComputedFields: never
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
        ComputedFields: never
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
      site_strings: {
        Row: {
          created_at: string
          id: string
          key: string
          locale: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key: string
          locale?: string
          updated_at?: string
          value?: string
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          locale?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
      admin_analytics: {
        Args: { from_day: string; to_day: string }
        Returns: Json
      }
      admin_analytics_headline: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_analytics_live: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_analytics_page: {
        Args: { from_day: string; page_path: string; to_day: string }
        Returns: Json
      }
      admin_delete_person: { Args: { person_email: string }; Returns: Json }
      admin_person_data: { Args: { person_email: string }; Returns: Json }
      admin_registration_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_team: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          id: string
          name: string
          role: Database["public"]["Enums"]["app_role"]
        }[]
      }
      registration_state: { Args: Record<PropertyKey, never>; Returns: Json }
      reorder_items: {
        Args: { ordered_ids: string[]; target_table: string }
        Returns: undefined
      }
      revert_content_change: { Args: { change_id: number }; Returns: undefined }
      site_content: { Args: Record<PropertyKey, never>; Returns: Json }
      track_consent: { Args: { payload: Json }; Returns: undefined }
      track_event: { Args: { payload: Json }; Returns: undefined }
      track_salt: { Args: Record<PropertyKey, never>; Returns: Json }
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
