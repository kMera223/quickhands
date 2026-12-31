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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      applications: {
        Row: {
          created_at: string
          job_id: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          job_id: string
          worker_id: string
        }
        Update: {
          created_at?: string
          job_id?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      job_confirmations: {
        Row: {
          attempts: number
          code_count: number
          code_hash: string
          counting_since: string
          created_at: string
          job_id: string
          sms_sent_at: string | null
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_count?: number
          code_hash: string
          counting_since?: string
          created_at?: string
          job_id: string
          sms_sent_at?: string | null
          verified_at?: string | null
        }
        Update: {
          attempts?: number
          code_count?: number
          code_hash?: string
          counting_since?: string
          created_at?: string
          job_id?: string
          sms_sent_at?: string | null
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "job_confirmations_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: true
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      job_contacts: {
        Row: {
          address: string
          job_id: string
          name: string | null
          phone: string
        }
        ComputedFields: never
        Insert: {
          address: string
          job_id: string
          name?: string | null
          phone: string
        }
        Update: {
          address?: string
          job_id?: string
          name?: string | null
          phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_contacts_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: true
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          area: string
          code_updated_at: string | null
          created_at: string
          description: string | null
          employer_id: string
          id: string
          price_pesewas: number
          scheduled_for: string | null
          status: Database["public"]["Enums"]["job_status"]
          title: string
          worker_id: string | null
        }
        ComputedFields: never
        Insert: {
          area: string
          code_updated_at?: string | null
          created_at?: string
          description?: string | null
          employer_id: string
          id?: string
          price_pesewas: number
          scheduled_for?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          title: string
          worker_id?: string | null
        }
        Update: {
          area?: string
          code_updated_at?: string | null
          created_at?: string
          description?: string | null
          employer_id?: string
          id?: string
          price_pesewas?: number
          scheduled_for?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          title?: string
          worker_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "jobs_employer_id_fkey"
            columns: ["employer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_pesewas: number
          created_at: string
          id: string
          job_id: string
          payout_simulated: boolean
          reference: string
          refund_started_at: string | null
          released_at: string | null
          status: string
          transfer_reference: string | null
        }
        ComputedFields: never
        Insert: {
          amount_pesewas: number
          created_at?: string
          id?: string
          job_id: string
          payout_simulated?: boolean
          reference: string
          refund_started_at?: string | null
          released_at?: string | null
          status?: string
          transfer_reference?: string | null
        }
        Update: {
          amount_pesewas?: number
          created_at?: string
          id?: string
          job_id?: string
          payout_simulated?: boolean
          reference?: string
          refund_started_at?: string | null
          released_at?: string | null
          status?: string
          transfer_reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      payout_details: {
        Row: {
          momo_network: string
          momo_number: string
          paystack_recipient_code: string | null
          updated_at: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          momo_network: string
          momo_number: string
          paystack_recipient_code?: string | null
          updated_at?: string
          worker_id: string
        }
        Update: {
          momo_network?: string
          momo_number?: string
          paystack_recipient_code?: string | null
          updated_at?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payout_details_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          deleted_at: string | null
          full_name: string | null
          id: string
          phone: string | null
          role: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          full_name?: string | null
          id: string
          phone?: string | null
          role?: string | null
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          role?: string | null
        }
        Relationships: []
      }
      webhook_events: {
        Row: {
          event_key: string
          payload: Json | null
          processed_at: string | null
          received_at: string
        }
        ComputedFields: never
        Insert: {
          event_key: string
          payload?: Json | null
          processed_at?: string | null
          received_at?: string
        }
        Update: {
          event_key?: string
          payload?: Json | null
          processed_at?: string | null
          received_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_worker: {
        Args: { p_job: string; p_worker: string }
        Returns: undefined
      }
      cancel_job: { Args: { p_job: string }; Returns: undefined }
      complete_work: { Args: { p_job: string }; Returns: undefined }
      create_job_code: {
        Args: { p_employer: string; p_job: string; p_resend: boolean }
        Returns: {
          code: string
          worker_phone: string
        }[]
      }
      get_code_status: { Args: { p_job: string }; Returns: string }
      mark_code_sent: { Args: { p_job: string }; Returns: undefined }
      post_job: {
        Args: {
          p_address: string
          p_area: string
          p_description?: string
          p_onsite_name?: string
          p_onsite_phone: string
          p_price_pesewas: number
          p_scheduled_for?: string
          p_title: string
        }
        Returns: string
      }
      record_payment_success: {
        Args: { p_amount_pesewas: number; p_reference: string }
        Returns: string
      }
      release_payment: { Args: { p_job: string }; Returns: string }
      set_payout_details: {
        Args: { p_momo_network: string; p_momo_number: string }
        Returns: undefined
      }
      start_work: { Args: { p_job: string }; Returns: undefined }
      verify_job_code: {
        Args: { p_code: string; p_job: string }
        Returns: string
      }
    }
    Enums: {
      job_status:
        | "posted"
        | "accepted"
        | "awaiting_payment"
        | "held"
        | "in_progress"
        | "work_done"
        | "confirmed"
        | "released"
        | "cancelled"
        | "refunded"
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
      job_status: [
        "posted",
        "accepted",
        "awaiting_payment",
        "held",
        "in_progress",
        "work_done",
        "confirmed",
        "released",
        "cancelled",
        "refunded",
      ],
    },
  },
} as const
