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
      app_meta: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      cash_push_deliveries: {
        Row: {
          device_token: string
          error: string | null
          opening_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          device_token: string
          error?: string | null
          opening_id: string
          status?: string
        }
        Update: {
          device_token?: string
          error?: string | null
          opening_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "cash_push_deliveries_device_token_fkey"
            columns: ["device_token"]
            isOneToOne: false
            referencedRelation: "push_devices"
            referencedColumns: ["device_token"]
          },
          {
            foreignKeyName: "cash_push_deliveries_opening_id_fkey"
            columns: ["opening_id"]
            isOneToOne: false
            referencedRelation: "cash_push_events"
            referencedColumns: ["opening_id"]
          },
        ]
      }
      cash_push_events: {
        Row: {
          body: string | null
          created_at: string
          opening_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          opening_id: string
          title?: string
        }
        Update: {
          body?: string | null
          created_at?: string
          opening_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "cash_push_events_opening_id_fkey"
            columns: ["opening_id"]
            isOneToOne: true
            referencedRelation: "store_openings"
            referencedColumns: ["opening_id"]
          },
        ]
      }
      customers: {
        Row: {
          city: string
          company_name: string
          customer_id: number
          email: string
        }
        ComputedFields: never
        Insert: {
          city: string
          company_name: string
          customer_id?: number
          email: string
        }
        Update: {
          city?: string
          company_name?: string
          customer_id?: number
          email?: string
        }
        Relationships: []
      }
      defects: {
        Row: {
          cost_price: number
          defect_id: number
          employee_id: number
          product_id: number
          quantity: number
          reason: string
          reported_date: string
        }
        ComputedFields: never
        Insert: {
          cost_price: number
          defect_id?: number
          employee_id: number
          product_id: number
          quantity: number
          reason: string
          reported_date?: string
        }
        Update: {
          cost_price?: number
          defect_id?: number
          employee_id?: number
          product_id?: number
          quantity?: number
          reason?: string
          reported_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "defects_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["product_id"]
          },
        ]
      }
      employee_accounts: {
        Row: {
          active: boolean
          auth_user_id: string
          birth_date: string | null
          created_at: string
          employee_id: number
          gender: string | null
          phone: string
          photo_path: string | null
          role: string
          session_version: number
          start_date: string
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          auth_user_id: string
          birth_date?: string | null
          created_at?: string
          employee_id: number
          gender?: string | null
          phone?: string
          photo_path?: string | null
          role?: string
          session_version?: number
          start_date?: string
          updated_at?: string
          username: string
        }
        Update: {
          active?: boolean
          auth_user_id?: string
          birth_date?: string | null
          created_at?: string
          employee_id?: number
          gender?: string | null
          phone?: string
          photo_path?: string | null
          role?: string
          session_version?: number
          start_date?: string
          updated_at?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_accounts_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: true
            referencedRelation: "employees"
            referencedColumns: ["employee_id"]
          },
        ]
      }
      employees: {
        Row: {
          email: string
          employee_id: number
          full_name: string
          position: string
          seller_code: string | null
        }
        ComputedFields: never
        Insert: {
          email: string
          employee_id?: number
          full_name: string
          position: string
          seller_code?: string | null
        }
        Update: {
          email?: string
          employee_id?: number
          full_name?: string
          position?: string
          seller_code?: string | null
        }
        Relationships: []
      }
      expenses: {
        Row: {
          amount: number
          category: string
          description: string
          expense_date: string
          expense_id: number
          title: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category: string
          description?: string
          expense_date: string
          expense_id: number
          title: string
        }
        Update: {
          amount?: number
          category?: string
          description?: string
          expense_date?: string
          expense_id?: number
          title?: string
        }
        Relationships: []
      }
      login_attempts: {
        Row: {
          failed_count: number
          locked_until: string | null
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          failed_count?: number
          locked_until?: string | null
          updated_at?: string
          username: string
        }
        Update: {
          failed_count?: number
          locked_until?: string | null
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      low_stock_alerts: {
        Row: {
          created_at: string
          product_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          product_id: number
        }
        Update: {
          created_at?: string
          product_id?: number
        }
        Relationships: []
      }
      order_items: {
        Row: {
          order_id: number
          order_item_id: number
          product_id: number
          quantity: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          order_id: number
          order_item_id?: number
          product_id: number
          quantity: number
          unit_price: number
        }
        Update: {
          order_id?: number
          order_item_id?: number
          product_id?: number
          quantity?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["product_id"]
          },
        ]
      }
      orders: {
        Row: {
          customer_id: number | null
          employee_id: number
          order_date: string
          order_id: number
          payment_method: Database["public"]["Enums"]["payment_method"] | null
          seller_name: string | null
          status: Database["public"]["Enums"]["order_status"]
          total_amount: number
        }
        ComputedFields: never
        Insert: {
          customer_id?: number | null
          employee_id: number
          order_date?: string
          order_id?: number
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          seller_name?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          total_amount?: number
        }
        Update: {
          customer_id?: number | null
          employee_id?: number
          order_date?: string
          order_id?: number
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          seller_name?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          total_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["customer_id"]
          },
        ]
      }
      procurements: {
        Row: {
          created_at: string
          employee_id: number
          lines: NonNullable<Json>
          procurement_id: number
        }
        ComputedFields: never
        Insert: {
          created_at: string
          employee_id: number
          lines?: NonNullable<Json>
          procurement_id: number
        }
        Update: {
          created_at?: string
          employee_id?: number
          lines?: NonNullable<Json>
          procurement_id?: number
        }
        Relationships: []
      }
      products: {
        Row: {
          barcode: string
          brand: string
          category: string
          cost_price: number
          description: string | null
          image_url: string | null
          models: string[]
          name: string
          platform: string
          price: number
          product_id: number
          sku: string
          stock_qty: number
          supplier_name: string | null
        }
        ComputedFields: never
        Insert: {
          barcode?: string
          brand?: string
          category: string
          cost_price: number
          description?: string | null
          image_url?: string | null
          models?: string[]
          name: string
          platform?: string
          price: number
          product_id?: number
          sku?: string
          stock_qty: number
          supplier_name?: string | null
        }
        Update: {
          barcode?: string
          brand?: string
          category?: string
          cost_price?: number
          description?: string | null
          image_url?: string | null
          models?: string[]
          name?: string
          platform?: string
          price?: number
          product_id?: number
          sku?: string
          stock_qty?: number
          supplier_name?: string | null
        }
        Relationships: []
      }
      push_devices: {
        Row: {
          device_token: string
          enabled: boolean
          role: string
          seller_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          device_token: string
          enabled?: boolean
          role?: string
          seller_id: string
          updated_at?: string
        }
        Update: {
          device_token?: string
          enabled?: boolean
          role?: string
          seller_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      push_events: {
        Row: {
          body: string
          created_at: string
          event_key: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          event_key: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          event_key?: string
          title?: string
        }
        Relationships: []
      }
      stock_movements: {
        Row: {
          created_at: string
          delta: number
          employee_id: number
          line_id: number
          movement_id: number
          previous_received: number
          procurement_id: number
          product_id: number
          received: number
          stock_after: number
          stock_before: number
        }
        ComputedFields: never
        Insert: {
          created_at: string
          delta: number
          employee_id: number
          line_id: number
          movement_id: number
          previous_received: number
          procurement_id: number
          product_id: number
          received: number
          stock_after: number
          stock_before: number
        }
        Update: {
          created_at?: string
          delta?: number
          employee_id?: number
          line_id?: number
          movement_id?: number
          previous_received?: number
          procurement_id?: number
          product_id?: number
          received?: number
          stock_after?: number
          stock_before?: number
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_procurement_id_fkey"
            columns: ["procurement_id"]
            isOneToOne: false
            referencedRelation: "procurements"
            referencedColumns: ["procurement_id"]
          },
          {
            foreignKeyName: "stock_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["product_id"]
          },
        ]
      }
      store_openings: {
        Row: {
          close_time: string | null
          closed_at: string | null
          date: string
          employee_id: number
          full_name: string
          opened_at: string
          opening_id: string
          time: string
        }
        ComputedFields: never
        Insert: {
          close_time?: string | null
          closed_at?: string | null
          date: string
          employee_id: number
          full_name: string
          opened_at: string
          opening_id: string
          time: string
        }
        Update: {
          close_time?: string | null
          closed_at?: string | null
          date?: string
          employee_id?: number
          full_name?: string
          opened_at?: string
          opening_id?: string
          time?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      close_cash_for_push: {
        Args: {
          p_closed_at: string
          p_employee_id: number
          p_notify: boolean
          p_opening_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      order_status: "New" | "Processing" | "Paid" | "Cancelled" | "Refunded"
      payment_method: "Cash" | "Card" | "Bank Transfer" | "Kaspi" | "Halyk"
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
      order_status: ["New", "Processing", "Paid", "Cancelled", "Refunded"],
      payment_method: ["Cash", "Card", "Bank Transfer", "Kaspi", "Halyk"],
    },
  },
} as const
