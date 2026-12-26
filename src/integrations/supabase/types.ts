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
      activations: {
        Row: {
          cancelled_at: string | null
          completed_at: string | null
          cost_price: number
          country_id: string
          created_at: string
          currency: string
          expires_at: string | null
          id: string
          idempotency_key: string
          operator_id: string | null
          otp_code: string | null
          phone_number: string | null
          price: number
          provider_activation_id: string | null
          provider_id: string
          provider_name: string
          provider_response: Json | null
          provider_service_id: string | null
          refunded_at: string | null
          service_id: string
          status: Database["public"]["Enums"]["activation_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          completed_at?: string | null
          cost_price?: number
          country_id: string
          created_at?: string
          currency?: string
          expires_at?: string | null
          id?: string
          idempotency_key: string
          operator_id?: string | null
          otp_code?: string | null
          phone_number?: string | null
          price: number
          provider_activation_id?: string | null
          provider_id: string
          provider_name?: string
          provider_response?: Json | null
          provider_service_id?: string | null
          refunded_at?: string | null
          service_id: string
          status?: Database["public"]["Enums"]["activation_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          cancelled_at?: string | null
          completed_at?: string | null
          cost_price?: number
          country_id?: string
          created_at?: string
          currency?: string
          expires_at?: string | null
          id?: string
          idempotency_key?: string
          operator_id?: string | null
          otp_code?: string | null
          phone_number?: string | null
          price?: number
          provider_activation_id?: string | null
          provider_id?: string
          provider_name?: string
          provider_response?: Json | null
          provider_service_id?: string | null
          refunded_at?: string | null
          service_id?: string
          status?: Database["public"]["Enums"]["activation_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activations_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activations_operator_id_fkey"
            columns: ["operator_id"]
            isOneToOne: false
            referencedRelation: "operators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activations_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activations_provider_service_id_fkey"
            columns: ["provider_service_id"]
            isOneToOne: false
            referencedRelation: "provider_services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activations_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_audit_logs: {
        Row: {
          action: string
          admin_id: string | null
          created_at: string
          details: Json | null
          entity_id: string | null
          entity_type: string
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id?: string | null
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type: string
          id?: string
        }
        Update: {
          action?: string
          admin_id?: string | null
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string
          id?: string
        }
        Relationships: []
      }
      admin_invites: {
        Row: {
          created_at: string
          email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
        }
        Update: {
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          brand_name: string
          id: boolean
          logo_url: string | null
          support_email: string | null
          support_whatsapp: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand_name?: string
          id?: boolean
          logo_url?: string | null
          support_email?: string | null
          support_whatsapp?: string | null
          updated_at?: string
        }
        Update: {
          brand_name?: string
          id?: boolean
          logo_url?: string | null
          support_email?: string | null
          support_whatsapp?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      countries: {
        Row: {
          created_at: string
          dial_code: string | null
          id: string
          is_active: boolean
          iso_code: string
          name_en: string
          name_pt: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dial_code?: string | null
          id?: string
          is_active?: boolean
          iso_code: string
          name_en?: string
          name_pt: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          dial_code?: string | null
          id?: string
          is_active?: boolean
          iso_code?: string
          name_en?: string
          name_pt?: string
          updated_at?: string
        }
        Relationships: []
      }
      favorite_services: {
        Row: {
          created_at: string
          service_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          service_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          service_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorite_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorite_services_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      manual_deposits: {
        Row: {
          amount: number
          created_at: string
          currency: string
          id: string
          method_code: string
          method_name: string
          payment_method_id: string
          receipt_path: string | null
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          sender_phone: string
          status: Database["public"]["Enums"]["deposit_status"]
          transaction_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency: string
          id?: string
          method_code: string
          method_name: string
          payment_method_id: string
          receipt_path?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sender_phone: string
          status?: Database["public"]["Enums"]["deposit_status"]
          transaction_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          method_code?: string
          method_name?: string
          payment_method_id?: string
          receipt_path?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sender_phone?: string
          status?: Database["public"]["Enums"]["deposit_status"]
          transaction_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "manual_deposits_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manual_deposits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      operators: {
        Row: {
          code: string
          country_id: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          country_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          code?: string
          country_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "operators_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_methods: {
        Row: {
          account_holder: string | null
          code: string
          country_codes: string[]
          created_at: string
          currency: string
          id: string
          instructions: string
          is_active: boolean
          is_archived: boolean
          logo_url: string | null
          max_amount: number
          min_amount: number
          name: string
          recipient_number: string | null
          sort_order: number
          updated_at: string
          ussd_code: string | null
        }
        ComputedFields: never
        Insert: {
          account_holder?: string | null
          code: string
          country_codes?: string[]
          created_at?: string
          currency?: string
          id?: string
          instructions?: string
          is_active?: boolean
          is_archived?: boolean
          logo_url?: string | null
          max_amount?: number
          min_amount?: number
          name: string
          recipient_number?: string | null
          sort_order?: number
          updated_at?: string
          ussd_code?: string | null
        }
        Update: {
          account_holder?: string | null
          code?: string
          country_codes?: string[]
          created_at?: string
          currency?: string
          id?: string
          instructions?: string
          is_active?: boolean
          is_archived?: boolean
          logo_url?: string | null
          max_amount?: number
          min_amount?: number
          name?: string
          recipient_number?: string | null
          sort_order?: number
          updated_at?: string
          ussd_code?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          country_code: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          is_suspended: boolean
          language: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          country_code?: string | null
          created_at?: string
          email: string
          full_name?: string
          id: string
          is_suspended?: boolean
          language?: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          country_code?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          is_suspended?: boolean
          language?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      provider_api_logs: {
        Row: {
          created_at: string
          duration_ms: number | null
          error_message: string | null
          id: string
          operation: string
          provider_id: string
          success: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          operation: string
          provider_id: string
          success: boolean
        }
        Update: {
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          operation?: string
          provider_id?: string
          success?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "provider_api_logs_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_credentials: {
        Row: {
          created_at: string
          id: string
          label: string
          provider_id: string
          secret_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label?: string
          provider_id: string
          secret_name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          provider_id?: string
          secret_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_credentials_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_services: {
        Row: {
          available_count: number
          cost_price: number
          country_id: string
          created_at: string
          id: string
          is_active: boolean
          last_synced_at: string | null
          operator_id: string | null
          provider_country_code: string
          provider_id: string
          provider_operator_code: string | null
          provider_service_code: string
          service_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          available_count?: number
          cost_price: number
          country_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          last_synced_at?: string | null
          operator_id?: string | null
          provider_country_code: string
          provider_id: string
          provider_operator_code?: string | null
          provider_service_code: string
          service_id: string
          updated_at?: string
        }
        Update: {
          available_count?: number
          cost_price?: number
          country_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          last_synced_at?: string | null
          operator_id?: string | null
          provider_country_code?: string
          provider_id?: string
          provider_operator_code?: string | null
          provider_service_code?: string
          service_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_services_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provider_services_operator_id_fkey"
            columns: ["operator_id"]
            isOneToOne: false
            referencedRelation: "operators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provider_services_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provider_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      providers: {
        Row: {
          activation_ttl_minutes: number
          adapter_key: string
          cancel_min_wait_seconds: number
          created_at: string
          currency: string
          exchange_rate: number
          health_status: string
          id: string
          is_active: boolean
          last_error: string | null
          last_error_at: string | null
          last_sync_at: string | null
          markup_percent: number
          name: string
          priority: number
          refund_on_cancel: boolean
          refund_on_expiry: boolean
          supports_cancel: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activation_ttl_minutes?: number
          adapter_key: string
          cancel_min_wait_seconds?: number
          created_at?: string
          currency?: string
          exchange_rate?: number
          health_status?: string
          id?: string
          is_active?: boolean
          last_error?: string | null
          last_error_at?: string | null
          last_sync_at?: string | null
          markup_percent?: number
          name: string
          priority?: number
          refund_on_cancel?: boolean
          refund_on_expiry?: boolean
          supports_cancel?: boolean
          updated_at?: string
        }
        Update: {
          activation_ttl_minutes?: number
          adapter_key?: string
          cancel_min_wait_seconds?: number
          created_at?: string
          currency?: string
          exchange_rate?: number
          health_status?: string
          id?: string
          is_active?: boolean
          last_error?: string | null
          last_error_at?: string | null
          last_sync_at?: string | null
          markup_percent?: number
          name?: string
          priority?: number
          refund_on_cancel?: boolean
          refund_on_expiry?: boolean
          supports_cancel?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      services: {
        Row: {
          category: string
          created_at: string
          icon_url: string | null
          id: string
          is_active: boolean
          is_popular: boolean
          margin_percent: number
          name: string
          slug: string
          supported_countries: string[] | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          icon_url?: string | null
          id?: string
          is_active?: boolean
          is_popular?: boolean
          margin_percent?: number
          name: string
          slug: string
          supported_countries?: string[] | null
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          icon_url?: string | null
          id?: string
          is_active?: boolean
          is_popular?: boolean
          margin_percent?: number
          name?: string
          slug?: string
          supported_countries?: string[] | null
          updated_at?: string
        }
        Relationships: []
      }
      sms_messages: {
        Row: {
          activation_id: string
          body: string
          code: string | null
          id: string
          provider_message_id: string
          received_at: string
          sender: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activation_id: string
          body: string
          code?: string | null
          id?: string
          provider_message_id: string
          received_at?: string
          sender?: string | null
          user_id: string
        }
        Update: {
          activation_id?: string
          body?: string
          code?: string | null
          id?: string
          provider_message_id?: string
          received_at?: string
          sender?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sms_messages_activation_id_fkey"
            columns: ["activation_id"]
            isOneToOne: false
            referencedRelation: "activations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sms_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      support_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          is_admin: boolean
          sender_id: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          is_admin?: boolean
          sender_id: string
          ticket_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_admin?: boolean
          sender_id?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          created_at: string
          id: string
          status: Database["public"]["Enums"]["ticket_status"]
          subject: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          status?: Database["public"]["Enums"]["ticket_status"]
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          status?: Database["public"]["Enums"]["ticket_status"]
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wallet_transactions: {
        Row: {
          amount: number
          balance_after: number
          created_at: string
          created_by: string | null
          description: string
          id: string
          reference_id: string | null
          reference_type: string | null
          type: Database["public"]["Enums"]["wallet_tx_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after: number
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          reference_id?: string | null
          reference_type?: string | null
          type: Database["public"]["Enums"]["wallet_tx_type"]
          user_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          reference_id?: string | null
          reference_type?: string | null
          type?: Database["public"]["Enums"]["wallet_tx_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wallets: {
        Row: {
          balance: number
          created_at: string
          currency: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          created_at?: string
          currency?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          currency?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      activation_refund: {
        Args: {
          _activation_id: string
          _reason: string
          _status: Database["public"]["Enums"]["activation_status"]
        }
        Returns: boolean
      }
      admin_activation_detail: {
        Args: { _activation_id: string }
        Returns: Json
      }
      admin_adjust_wallet: {
        Args: {
          _amount: number
          _is_credit: boolean
          _reason: string
          _user_id: string
        }
        Returns: number
      }
      admin_review_deposit: {
        Args: { _approve: boolean; _deposit_id: string; _reason?: string }
        Returns: Database["public"]["Enums"]["deposit_status"]
      }
      admin_set_suspended: {
        Args: { _suspended: boolean; _user_id: string }
        Returns: undefined
      }
      admin_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      catalog_countries: {
        Args: Record<PropertyKey, never>
        Returns: {
          dial_code: string
          id: string
          iso_code: string
          name_en: string
          name_pt: string
        }[]
      }
      catalog_offers: {
        Args: { _country_id: string; _operator_id?: string }
        Returns: {
          available_count: number
          category: string
          currency: string
          icon_url: string
          is_popular: boolean
          name: string
          price: number
          provider_service_id: string
          service_id: string
          slug: string
        }[]
      }
      catalog_operators: {
        Args: { _country_id: string }
        Returns: {
          id: string
          name: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      offer_price: {
        Args: { _cost: number; _margin: number; _markup: number; _rate: number }
        Returns: number
      }
      purchase_reserve: {
        Args: {
          _expected_price: number
          _idempotency_key: string
          _provider_service_id: string
          _user_id: string
        }
        Returns: Json
      }
      submit_manual_deposit: {
        Args: {
          _amount: number
          _payment_method_id: string
          _receipt_path?: string
          _sender_phone: string
          _transaction_id: string
        }
        Returns: string
      }
      wallet_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          total_deposits: number
          total_purchases: number
          total_refunds: number
        }[]
      }
    }
    Enums: {
      activation_status:
        | "pending"
        | "waiting_sms"
        | "sms_received"
        | "completed"
        | "cancelled"
        | "expired"
        | "refunded"
      app_role: "admin" | "customer"
      deposit_status: "pending" | "approved" | "rejected"
      ticket_status: "open" | "answered" | "closed"
      wallet_tx_type:
        | "deposit"
        | "purchase"
        | "refund"
        | "admin_credit"
        | "admin_debit"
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
      activation_status: [
        "pending",
        "waiting_sms",
        "sms_received",
        "completed",
        "cancelled",
        "expired",
        "refunded",
      ],
      app_role: ["admin", "customer"],
      deposit_status: ["pending", "approved", "rejected"],
      ticket_status: ["open", "answered", "closed"],
      wallet_tx_type: [
        "deposit",
        "purchase",
        "refund",
        "admin_credit",
        "admin_debit",
      ],
    },
  },
} as const
