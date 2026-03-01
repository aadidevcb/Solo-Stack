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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      application_status_history: {
        Row: {
          application_id: string | null
          changed_at: string | null
          id: string
          new_status: string
          note: string | null
          old_status: string | null
        }
        Insert: {
          application_id?: string | null
          changed_at?: string | null
          id?: string
          new_status: string
          note?: string | null
          old_status?: string | null
        }
        Update: {
          application_id?: string | null
          changed_at?: string | null
          id?: string
          new_status?: string
          note?: string | null
          old_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "application_status_history_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
        ]
      }
      applications: {
        Row: {
          application_email_body: string | null
          application_email_subject: string | null
          applied_at: string | null
          applied_via_email: string | null
          apply_method: string | null
          created_at: string | null
          customer_id: string | null
          follow_up_date: string | null
          follow_up_sent: boolean | null
          id: string
          notes: string | null
          opportunity_type: string | null
          pitch_id: string | null
          response_date: string | null
          response_notes: string | null
          response_received: boolean | null
          status: string
          updated_at: string | null
        }
        Insert: {
          application_email_body?: string | null
          application_email_subject?: string | null
          applied_at?: string | null
          applied_via_email?: string | null
          apply_method?: string | null
          created_at?: string | null
          customer_id?: string | null
          follow_up_date?: string | null
          follow_up_sent?: boolean | null
          id?: string
          notes?: string | null
          opportunity_type?: string | null
          pitch_id?: string | null
          response_date?: string | null
          response_notes?: string | null
          response_received?: boolean | null
          status?: string
          updated_at?: string | null
        }
        Update: {
          application_email_body?: string | null
          application_email_subject?: string | null
          applied_at?: string | null
          applied_via_email?: string | null
          apply_method?: string | null
          created_at?: string | null
          customer_id?: string | null
          follow_up_date?: string | null
          follow_up_sent?: boolean | null
          id?: string
          notes?: string | null
          opportunity_type?: string | null
          pitch_id?: string | null
          response_date?: string | null
          response_notes?: string | null
          response_received?: boolean | null
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "applications_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_pitch_id_fkey"
            columns: ["pitch_id"]
            isOneToOne: false
            referencedRelation: "pitches"
            referencedColumns: ["id"]
          },
        ]
      }
      bulk_apply_emails: {
        Row: {
          application_id: string | null
          body: string
          bulk_job_id: string | null
          created_at: string | null
          error_message: string | null
          id: string
          job_listing_id: string | null
          sent_at: string | null
          status: string | null
          subject: string
          to_email: string
        }
        Insert: {
          application_id?: string | null
          body: string
          bulk_job_id?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          job_listing_id?: string | null
          sent_at?: string | null
          status?: string | null
          subject: string
          to_email: string
        }
        Update: {
          application_id?: string | null
          body?: string
          bulk_job_id?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          job_listing_id?: string | null
          sent_at?: string | null
          status?: string | null
          subject?: string
          to_email?: string
        }
        Relationships: [
          {
            foreignKeyName: "bulk_apply_emails_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bulk_apply_emails_bulk_job_id_fkey"
            columns: ["bulk_job_id"]
            isOneToOne: false
            referencedRelation: "bulk_apply_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bulk_apply_emails_job_listing_id_fkey"
            columns: ["job_listing_id"]
            isOneToOne: false
            referencedRelation: "job_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      bulk_apply_jobs: {
        Row: {
          completed_at: string | null
          created_at: string | null
          customer_id: string | null
          failed_count: number | null
          id: string
          sent_count: number | null
          started_at: string | null
          status: string | null
          template_id: string | null
          total_count: number
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          customer_id?: string | null
          failed_count?: number | null
          id?: string
          sent_count?: number | null
          started_at?: string | null
          status?: string | null
          template_id?: string | null
          total_count: number
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          customer_id?: string | null
          failed_count?: number | null
          id?: string
          sent_count?: number | null
          started_at?: string | null
          status?: string | null
          template_id?: string | null
          total_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "bulk_apply_jobs_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bulk_apply_jobs_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "email_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_projects: {
        Row: {
          created_at: string | null
          customer_id: string | null
          description: string
          id: string
          outcome: string | null
          title: string
        }
        Insert: {
          created_at?: string | null
          customer_id?: string | null
          description: string
          id?: string
          outcome?: string | null
          title: string
        }
        Update: {
          created_at?: string | null
          customer_id?: string | null
          description?: string
          id?: string
          outcome?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_projects_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_skills: {
        Row: {
          category: string
          confidence_score: number | null
          created_at: string | null
          customer_id: string | null
          id: string
          skill: string
        }
        Insert: {
          category: string
          confidence_score?: number | null
          created_at?: string | null
          customer_id?: string | null
          id?: string
          skill: string
        }
        Update: {
          category?: string
          confidence_score?: number | null
          created_at?: string | null
          customer_id?: string | null
          id?: string
          skill?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_skills_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          bio: string | null
          created_at: string | null
          id: string
          name: string
          user_id: string | null
        }
        Insert: {
          bio?: string | null
          created_at?: string | null
          id?: string
          name: string
          user_id?: string | null
        }
        Update: {
          bio?: string | null
          created_at?: string | null
          id?: string
          name?: string
          user_id?: string | null
        }
        Relationships: []
      }
      email_templates: {
        Row: {
          body: string
          created_at: string | null
          customer_id: string | null
          id: string
          is_default: boolean | null
          name: string
          subject_line: string
        }
        Insert: {
          body: string
          created_at?: string | null
          customer_id?: string | null
          id?: string
          is_default?: boolean | null
          name: string
          subject_line: string
        }
        Update: {
          body?: string
          created_at?: string | null
          customer_id?: string | null
          id?: string
          is_default?: boolean | null
          name?: string
          subject_line?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_templates_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      individual_issues: {
        Row: {
          created_at: string | null
          id: string
          platform: string
          post_text: string
          problem_category: string | null
          source_url: string | null
          trigger_category: string | null
          username: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          platform: string
          post_text: string
          problem_category?: string | null
          source_url?: string | null
          trigger_category?: string | null
          username: string
        }
        Update: {
          created_at?: string | null
          id?: string
          platform?: string
          post_text?: string
          problem_category?: string | null
          source_url?: string | null
          trigger_category?: string | null
          username?: string
        }
        Relationships: []
      }
      job_listings: {
        Row: {
          apply_email: string | null
          apply_url: string | null
          company_id: string | null
          company_name: string
          created_at: string | null
          department: string | null
          description: string
          id: string
          is_active: boolean | null
          job_title: string
          job_type: string | null
          location: string | null
          nice_to_have_skills: string[] | null
          required_skills: string[] | null
          salary_range: string | null
          scraped_at: string | null
          seniority_level: string | null
          source: "ai_generated" | "scraped" | "careers_page"
          trigger_category: string | null
        }
        Insert: {
          apply_email?: string | null
          apply_url?: string | null
          company_id?: string | null
          company_name: string
          created_at?: string | null
          department?: string | null
          description: string
          id?: string
          is_active?: boolean | null
          job_title: string
          job_type?: string | null
          location?: string | null
          nice_to_have_skills?: string[] | null
          required_skills?: string[] | null
          salary_range?: string | null
          scraped_at?: string | null
          seniority_level?: string | null
          source?: "ai_generated" | "scraped" | "careers_page"
          trigger_category?: string | null
        }
        Update: {
          apply_email?: string | null
          apply_url?: string | null
          company_id?: string | null
          company_name?: string
          created_at?: string | null
          department?: string | null
          description?: string
          id?: string
          is_active?: boolean | null
          job_title?: string
          job_type?: string | null
          location?: string | null
          nice_to_have_skills?: string[] | null
          required_skills?: string[] | null
          salary_range?: string | null
          scraped_at?: string | null
          seniority_level?: string | null
          source?: "ai_generated" | "scraped" | "careers_page"
          trigger_category?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "job_listings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "tracked_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          capability_verdict: string | null
          created_at: string | null
          customer_id: string | null
          gaps: string[] | null
          id: string
          individual_issue_id: string | null
          job_listing_id: string | null
          match_score: number | null
          opportunity_type: string
          pitch_angle: string | null
          reasoning: string | null
          weak_signal_id: string | null
        }
        Insert: {
          capability_verdict?: string | null
          created_at?: string | null
          customer_id?: string | null
          gaps?: string[] | null
          id?: string
          individual_issue_id?: string | null
          job_listing_id?: string | null
          match_score?: number | null
          opportunity_type: string
          pitch_angle?: string | null
          reasoning?: string | null
          weak_signal_id?: string | null
        }
        Update: {
          capability_verdict?: string | null
          created_at?: string | null
          customer_id?: string | null
          gaps?: string[] | null
          id?: string
          individual_issue_id?: string | null
          job_listing_id?: string | null
          match_score?: number | null
          opportunity_type?: string
          pitch_angle?: string | null
          reasoning?: string | null
          weak_signal_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "matches_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_individual_issue_id_fkey"
            columns: ["individual_issue_id"]
            isOneToOne: false
            referencedRelation: "individual_issues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_job_listing_id_fkey"
            columns: ["job_listing_id"]
            isOneToOne: false
            referencedRelation: "job_listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_weak_signal_id_fkey"
            columns: ["weak_signal_id"]
            isOneToOne: false
            referencedRelation: "weak_signals"
            referencedColumns: ["id"]
          },
        ]
      }
      pitches: {
        Row: {
          created_at: string | null
          customer_id: string | null
          id: string
          match_id: string | null
          opportunity_type: string | null
          pitch_text: string
          status: string | null
        }
        Insert: {
          created_at?: string | null
          customer_id?: string | null
          id?: string
          match_id?: string | null
          opportunity_type?: string | null
          pitch_text: string
          status?: string | null
        }
        Update: {
          created_at?: string | null
          customer_id?: string | null
          id?: string
          match_id?: string | null
          opportunity_type?: string | null
          pitch_text?: string
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pitches_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pitches_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      tracked_companies: {
        Row: {
          careers_url: string
          created_at: string | null
          id: string
          industry: string | null
          name: string
          size: string | null
          website: string
        }
        Insert: {
          careers_url: string
          created_at?: string | null
          id?: string
          industry?: string | null
          name: string
          size?: string | null
          website: string
        }
        Update: {
          careers_url?: string
          created_at?: string | null
          id?: string
          industry?: string | null
          name?: string
          size?: string | null
          website?: string
        }
        Relationships: []
      }
      weak_signals: {
        Row: {
          author: string | null
          company_name: string
          created_at: string | null
          id: string
          is_real: boolean
          pain_category: string | null
          platform: string
          raw_text: string | null
          review_text: string
          severity: number
          source_url: string | null
          star_rating: number | null
          trigger_category: string | null
        }
        Insert: {
          author?: string | null
          company_name: string
          created_at?: string | null
          id?: string
          is_real?: boolean
          pain_category?: string | null
          platform: string
          raw_text?: string | null
          review_text: string
          severity?: number
          source_url?: string | null
          star_rating?: number | null
          trigger_category?: string | null
        }
        Update: {
          author?: string | null
          company_name?: string
          created_at?: string | null
          id?: string
          is_real?: boolean
          pain_category?: string | null
          platform?: string
          raw_text?: string | null
          review_text?: string
          severity?: number
          source_url?: string | null
          star_rating?: number | null
          trigger_category?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
