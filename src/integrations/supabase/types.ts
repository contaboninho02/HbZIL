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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      addresses: {
        Row: {
          cep: string
          city: string
          complement: string | null
          created_at: string
          id: string
          is_default: boolean
          label: string | null
          neighborhood: string
          number: string
          recipient: string | null
          state: string
          street: string
          updated_at: string
          user_id: string
        }
        Insert: {
          cep: string
          city: string
          complement?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string | null
          neighborhood: string
          number: string
          recipient?: string | null
          state: string
          street: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cep?: string
          city?: string
          complement?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string | null
          neighborhood?: string
          number?: string
          recipient?: string | null
          state?: string
          street?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      chat_conversations: {
        Row: {
          attendant_name: string | null
          created_at: string
          id: string
          last_message_at: string
          mode: string
          post_sale: boolean
          post_sale_replies: number
          session_token: string
          status: string
          topic: string | null
          updated_at: string
          visitor_city: string | null
          visitor_device: string | null
          visitor_email: string | null
          visitor_name: string | null
          visitor_phone: string | null
        }
        Insert: {
          attendant_name?: string | null
          created_at?: string
          id?: string
          last_message_at?: string
          mode?: string
          post_sale?: boolean
          post_sale_replies?: number
          session_token: string
          status?: string
          topic?: string | null
          updated_at?: string
          visitor_city?: string | null
          visitor_device?: string | null
          visitor_email?: string | null
          visitor_name?: string | null
          visitor_phone?: string | null
        }
        Update: {
          attendant_name?: string | null
          created_at?: string
          id?: string
          last_message_at?: string
          mode?: string
          post_sale?: boolean
          post_sale_replies?: number
          session_token?: string
          status?: string
          topic?: string | null
          updated_at?: string
          visitor_city?: string | null
          visitor_device?: string | null
          visitor_email?: string | null
          visitor_name?: string | null
          visitor_phone?: string | null
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          role: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          role: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_pending_replies: {
        Row: {
          conversation_id: string
          created_at: string
          due_at: string
          id: string
          kind: string
          payload: Json | null
          processed_at: string | null
        }
        Insert: {
          conversation_id: string
          created_at?: string
          due_at: string
          id?: string
          kind?: string
          payload?: Json | null
          processed_at?: string | null
        }
        Update: {
          conversation_id?: string
          created_at?: string
          due_at?: string
          id?: string
          kind?: string
          payload?: Json | null
          processed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_pending_replies_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_post_sale_contacts: {
        Row: {
          contact: string
          created_at: string
          id: string
          notified_at: string | null
        }
        Insert: {
          contact: string
          created_at?: string
          id?: string
          notified_at?: string | null
        }
        Update: {
          contact?: string
          created_at?: string
          id?: string
          notified_at?: string | null
        }
        Relationships: []
      }
      funnel_events: {
        Row: {
          created_at: string
          device: string | null
          id: string
          product_handle: string | null
          session_id: string
          stage: string
        }
        Insert: {
          created_at?: string
          device?: string | null
          id?: string
          product_handle?: string | null
          session_id: string
          stage: string
        }
        Update: {
          created_at?: string
          device?: string | null
          id?: string
          product_handle?: string | null
          session_id?: string
          stage?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          created_at: string
          customer_name: string | null
          email: string
          id: string
          items: Json
          payment_method: string | null
          payment_status: string
          shipping_address: Json | null
          shipping_cents: number
          status: string
          subtotal_cents: number
          total_cents: number
          tracking_code: string | null
          tracking_url: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          customer_name?: string | null
          email: string
          id?: string
          items?: Json
          payment_method?: string | null
          payment_status?: string
          shipping_address?: Json | null
          shipping_cents?: number
          status?: string
          subtotal_cents?: number
          total_cents?: number
          tracking_code?: string | null
          tracking_url?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          customer_name?: string | null
          email?: string
          id?: string
          items?: Json
          payment_method?: string | null
          payment_status?: string
          shipping_address?: Json | null
          shipping_cents?: number
          status?: string
          subtotal_cents?: number
          total_cents?: number
          tracking_code?: string | null
          tracking_url?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      panel_access_log: {
        Row: {
          city: string | null
          country: string | null
          created_at: string
          device: string | null
          id: string
          ip: string | null
          phase: string
          state: string | null
          user_agent: string | null
        }
        Insert: {
          city?: string | null
          country?: string | null
          created_at?: string
          device?: string | null
          id?: string
          ip?: string | null
          phase: string
          state?: string | null
          user_agent?: string | null
        }
        Update: {
          city?: string | null
          country?: string | null
          created_at?: string
          device?: string | null
          id?: string
          ip?: string | null
          phase?: string
          state?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          birth_date: string | null
          cpf: string | null
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          birth_date?: string | null
          cpf?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          birth_date?: string | null
          cpf?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      review_submissions: {
        Row: {
          comment: string
          created_at: string
          id: string
          name: string
          rating: number
        }
        Insert: {
          comment: string
          created_at?: string
          id?: string
          name: string
          rating: number
        }
        Update: {
          comment?: string
          created_at?: string
          id?: string
          name?: string
          rating?: number
        }
        Relationships: []
      }
      site_event_log: {
        Row: {
          active_time_ms: number
          attribution: Json
          cart_items_count: number
          cart_value_cents: number
          city: string | null
          country: string | null
          created_at: string
          device: string | null
          event_id: string
          event_name: string
          forward_attempts: number
          forward_error: string | null
          forward_status: string
          forwarded_at: string | null
          id: string
          journey_id: string | null
          max_scroll_percent: number
          metadata: Json
          occurred_at: string
          page_path: string | null
          page_url: string | null
          price_cents: number
          product_handle: string | null
          product_id: string | null
          referrer: string | null
          site_session_id: string | null
          state: string | null
          updated_at: string
          variant_id: string | null
          visitor_id: string | null
        }
        Insert: {
          active_time_ms?: number
          attribution?: Json
          cart_items_count?: number
          cart_value_cents?: number
          city?: string | null
          country?: string | null
          created_at?: string
          device?: string | null
          event_id: string
          event_name: string
          forward_attempts?: number
          forward_error?: string | null
          forward_status?: string
          forwarded_at?: string | null
          id?: string
          journey_id?: string | null
          max_scroll_percent?: number
          metadata?: Json
          occurred_at?: string
          page_path?: string | null
          page_url?: string | null
          price_cents?: number
          product_handle?: string | null
          product_id?: string | null
          referrer?: string | null
          site_session_id?: string | null
          state?: string | null
          updated_at?: string
          variant_id?: string | null
          visitor_id?: string | null
        }
        Update: {
          active_time_ms?: number
          attribution?: Json
          cart_items_count?: number
          cart_value_cents?: number
          city?: string | null
          country?: string | null
          created_at?: string
          device?: string | null
          event_id?: string
          event_name?: string
          forward_attempts?: number
          forward_error?: string | null
          forward_status?: string
          forwarded_at?: string | null
          id?: string
          journey_id?: string | null
          max_scroll_percent?: number
          metadata?: Json
          occurred_at?: string
          page_path?: string | null
          page_url?: string | null
          price_cents?: number
          product_handle?: string | null
          product_id?: string | null
          referrer?: string | null
          site_session_id?: string | null
          state?: string | null
          updated_at?: string
          variant_id?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
      site_sessions: {
        Row: {
          campaign_id: string | null
          city: string | null
          country: string | null
          created_at: string
          device: string | null
          first_touch: Json | null
          gbraid: string | null
          gclid: string | null
          id: string
          ip: string | null
          journey_id: string | null
          landing_page: string | null
          last_non_direct_touch: Json | null
          last_product: string | null
          last_seen_at: string
          lat: number | null
          lng: number | null
          original_referrer: string | null
          session_id: string
          session_touch: Json | null
          state: string | null
          status: string
          visitor_id: string | null
          wbraid: string | null
        }
        Insert: {
          campaign_id?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          device?: string | null
          first_touch?: Json | null
          gbraid?: string | null
          gclid?: string | null
          id?: string
          ip?: string | null
          journey_id?: string | null
          landing_page?: string | null
          last_non_direct_touch?: Json | null
          last_product?: string | null
          last_seen_at?: string
          lat?: number | null
          lng?: number | null
          original_referrer?: string | null
          session_id: string
          session_touch?: Json | null
          state?: string | null
          status?: string
          visitor_id?: string | null
          wbraid?: string | null
        }
        Update: {
          campaign_id?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          device?: string | null
          first_touch?: Json | null
          gbraid?: string | null
          gclid?: string | null
          id?: string
          ip?: string | null
          journey_id?: string | null
          landing_page?: string | null
          last_non_direct_touch?: Json | null
          last_product?: string | null
          last_seen_at?: string
          lat?: number | null
          lng?: number | null
          original_referrer?: string | null
          session_id?: string
          session_touch?: Json | null
          state?: string | null
          status?: string
          visitor_id?: string | null
          wbraid?: string | null
        }
        Relationships: []
      }
      store_settings: {
        Row: {
          key: string
          updated_at: string
          value: Json
        }
        Insert: {
          key: string
          updated_at?: string
          value: Json
        }
        Update: {
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "customer"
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
      app_role: ["admin", "customer"],
    },
  },
} as const
