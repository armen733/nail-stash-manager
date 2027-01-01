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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      abandoned_carts: {
        Row: {
          converted_at: string | null
          created_at: string
          email: string | null
          email_sent_at: string | null
          id: string
          items: NonNullable<Json>
          name: string | null
          total: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          converted_at?: string | null
          created_at?: string
          email?: string | null
          email_sent_at?: string | null
          id?: string
          items?: NonNullable<Json>
          name?: string | null
          total?: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          converted_at?: string | null
          created_at?: string
          email?: string | null
          email_sent_at?: string | null
          id?: string
          items?: NonNullable<Json>
          name?: string | null
          total?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "abandoned_carts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_report_sessions: {
        Row: {
          created_at: string
          days: number
          id: string
          messages: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          days?: number
          id?: string
          messages?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          days?: number
          id?: string
          messages?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ambassador_shipment_items: {
        Row: {
          created_at: string
          id: string
          product_id: string
          quantity: number
          shipment_id: string
          unit_cost: number
          unit_retail: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          quantity: number
          shipment_id: string
          unit_cost?: number
          unit_retail?: number
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          quantity?: number
          shipment_id?: string
          unit_cost?: number
          unit_retail?: number
        }
        Relationships: [
          {
            foreignKeyName: "ambassador_shipment_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ambassador_shipment_items_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "ambassador_shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      ambassador_shipments: {
        Row: {
          ambassador_id: string
          created_at: string
          created_by: string | null
          id: string
          label_cost: number | null
          notes: string | null
          ship_to_address: string | null
          shipping_label_url: string | null
          total_cost: number
          total_retail: number
          tracking_number: string | null
        }
        ComputedFields: never
        Insert: {
          ambassador_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          label_cost?: number | null
          notes?: string | null
          ship_to_address?: string | null
          shipping_label_url?: string | null
          total_cost?: number
          total_retail?: number
          tracking_number?: string | null
        }
        Update: {
          ambassador_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          label_cost?: number | null
          notes?: string | null
          ship_to_address?: string | null
          shipping_label_url?: string | null
          total_cost?: number
          total_retail?: number
          tracking_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ambassador_shipments_ambassador_id_fkey"
            columns: ["ambassador_id"]
            isOneToOne: false
            referencedRelation: "ambassadors"
            referencedColumns: ["id"]
          },
        ]
      }
      ambassadors: {
        Row: {
          address: string | null
          created_at: string
          email: string | null
          id: string
          instagram: string | null
          name: string
          notes: string | null
          phone: string | null
          referrer_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          email?: string | null
          id?: string
          instagram?: string | null
          name: string
          notes?: string | null
          phone?: string | null
          referrer_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          email?: string | null
          id?: string
          instagram?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
          referrer_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ambassadors_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrers"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          actor_name: string | null
          created_at: string
          entity_id: string | null
          entity_label: string | null
          entity_type: string
          id: string
          metadata: Json | null
          summary: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          entity_id?: string | null
          entity_label?: string | null
          entity_type: string
          id?: string
          metadata?: Json | null
          summary?: string | null
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          entity_id?: string | null
          entity_label?: string | null
          entity_type?: string
          id?: string
          metadata?: Json | null
          summary?: string | null
        }
        Relationships: []
      }
      bulk_product_sale_items: {
        Row: {
          created_at: string
          id: string
          original_price: number
          product_id: string
          sale_id: string
          sale_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          original_price: number
          product_id: string
          sale_id: string
          sale_price: number
        }
        Update: {
          created_at?: string
          id?: string
          original_price?: number
          product_id?: string
          sale_id?: string
          sale_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "bulk_product_sale_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bulk_product_sale_items_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "bulk_product_sales"
            referencedColumns: ["id"]
          },
        ]
      }
      bulk_product_sales: {
        Row: {
          categories: string[] | null
          created_at: string
          created_by: string | null
          discount_percent: number
          ended_at: string | null
          id: string
          name: string
          status: string
        }
        ComputedFields: never
        Insert: {
          categories?: string[] | null
          created_at?: string
          created_by?: string | null
          discount_percent: number
          ended_at?: string | null
          id?: string
          name: string
          status?: string
        }
        Update: {
          categories?: string[] | null
          created_at?: string
          created_by?: string | null
          discount_percent?: number
          ended_at?: string | null
          id?: string
          name?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "bulk_product_sales_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      business_expenses: {
        Row: {
          amount: number
          category: string
          created_at: string
          created_by: string | null
          description: string | null
          expense_date: string
          id: string
          is_recurring: boolean | null
          notes: string | null
          recurring_frequency: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          category: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          expense_date?: string
          id?: string
          is_recurring?: boolean | null
          notes?: string | null
          recurring_frequency?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          expense_date?: string
          id?: string
          is_recurring?: boolean | null
          notes?: string | null
          recurring_frequency?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      category_field_configs: {
        Row: {
          category: string
          created_at: string | null
          display_order: number | null
          field_label: string
          field_name: string
          field_type: string
          id: string
          is_required: boolean | null
          options: Json | null
          placeholder: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string | null
          display_order?: number | null
          field_label: string
          field_name: string
          field_type?: string
          id?: string
          is_required?: boolean | null
          options?: Json | null
          placeholder?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string
          created_at?: string | null
          display_order?: number | null
          field_label?: string
          field_name?: string
          field_type?: string
          id?: string
          is_required?: boolean | null
          options?: Json | null
          placeholder?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      category_variant_types: {
        Row: {
          category: string
          created_at: string | null
          display_order: number | null
          id: string
          variant_type: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string | null
          display_order?: number | null
          id?: string
          variant_type: string
        }
        Update: {
          category?: string
          created_at?: string | null
          display_order?: number | null
          id?: string
          variant_type?: string
        }
        Relationships: []
      }
      company_settings: {
        Row: {
          address: string | null
          company_name: string
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          default_supply_store_discount_percent: number
          default_supply_store_markup_percent: number
          id: string
          instagram: string | null
          logo_url: string | null
          tagline: string | null
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          company_name?: string
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          default_supply_store_discount_percent?: number
          default_supply_store_markup_percent?: number
          id?: string
          instagram?: string | null
          logo_url?: string | null
          tagline?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          company_name?: string
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          default_supply_store_discount_percent?: number
          default_supply_store_markup_percent?: number
          id?: string
          instagram?: string | null
          logo_url?: string | null
          tagline?: string | null
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      customer_referrals: {
        Row: {
          created_at: string
          customer_id: string
          id: string
          referral_code_used: string
          referred_at: string
          referrer_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          id?: string
          referral_code_used: string
          referred_at?: string
          referrer_id: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          id?: string
          referral_code_used?: string
          referred_at?: string
          referrer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_referrals_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_referrals_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrers"
            referencedColumns: ["id"]
          },
        ]
      }
      discount_code_redemptions: {
        Row: {
          code: string
          code_id: string
          created_at: string
          id: string
          order_id: string | null
          redeemed_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          code_id: string
          created_at?: string
          id?: string
          order_id?: string | null
          redeemed_at?: string
          user_id: string
        }
        Update: {
          code?: string
          code_id?: string
          created_at?: string
          id?: string
          order_id?: string | null
          redeemed_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "discount_code_redemptions_code_id_fkey"
            columns: ["code_id"]
            isOneToOne: false
            referencedRelation: "discount_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discount_code_redemptions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      discount_codes: {
        Row: {
          code: string
          created_at: string | null
          current_uses: number | null
          discount_percent: number
          id: string
          is_active: boolean | null
          locked_user_id: string | null
          max_uses: number | null
          min_order_amount: number | null
          one_per_user: boolean
          referrer_id: string | null
          single_account_only: boolean
          valid_from: string | null
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string | null
          current_uses?: number | null
          discount_percent: number
          id?: string
          is_active?: boolean | null
          locked_user_id?: string | null
          max_uses?: number | null
          min_order_amount?: number | null
          one_per_user?: boolean
          referrer_id?: string | null
          single_account_only?: boolean
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          current_uses?: number | null
          discount_percent?: number
          id?: string
          is_active?: boolean | null
          locked_user_id?: string | null
          max_uses?: number | null
          min_order_amount?: number | null
          one_per_user?: boolean
          referrer_id?: string | null
          single_account_only?: boolean
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "discount_codes_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrers"
            referencedColumns: ["id"]
          },
        ]
      }
      location_product_prices: {
        Row: {
          created_at: string
          id: string
          location_id: string
          notes: string | null
          price_usd: number
          product_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          location_id: string
          notes?: string | null
          price_usd: number
          product_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          location_id?: string
          notes?: string | null
          price_usd?: number
          product_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "location_product_prices_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "stock_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "location_product_prices_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      loyalty_settings: {
        Row: {
          created_at: string
          id: string
          points_per_dollar: number
          points_required_for_redemption: number
          redemption_value_usd: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          points_per_dollar?: number
          points_required_for_redemption?: number
          redemption_value_usd?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          points_per_dollar?: number
          points_required_for_redemption?: number
          redemption_value_usd?: number
          updated_at?: string
        }
        Relationships: []
      }
      loyalty_transactions: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          order_id: string | null
          points: number
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          order_id?: string | null
          points: number
          type: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          order_id?: string | null
          points?: number
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      newsletter_subscribers: {
        Row: {
          created_at: string | null
          email: string
          id: string
          name: string | null
          used_welcome_code: boolean | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email: string
          id?: string
          name?: string | null
          used_welcome_code?: boolean | null
        }
        Update: {
          created_at?: string | null
          email?: string
          id?: string
          name?: string | null
          used_welcome_code?: boolean | null
        }
        Relationships: []
      }
      order_edit_history: {
        Row: {
          created_at: string
          edited_at: string
          edited_by: string | null
          id: string
          order_id: string
          snapshot: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          edited_at?: string
          edited_by?: string | null
          id?: string
          order_id: string
          snapshot: NonNullable<Json>
        }
        Update: {
          created_at?: string
          edited_at?: string
          edited_by?: string | null
          id?: string
          order_id?: string
          snapshot?: NonNullable<Json>
        }
        Relationships: []
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          line_total: number
          order_id: string
          product_id: string
          quantity: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          line_total: number
          order_id: string
          product_id: string
          quantity: number
          unit_price: number
        }
        Update: {
          created_at?: string
          id?: string
          line_total?: number
          order_id?: string
          product_id?: string
          quantity?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          amount_paid: number
          auto_redeem_points: boolean
          balance_due: number
          created_at: string
          created_by: string | null
          customer_address: string | null
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          discount_amount: number | null
          discount_code: string | null
          flag_reason: string | null
          id: string
          invoice_number: string | null
          notes: string | null
          order_date: string
          points_earned: number | null
          points_redeemed: number | null
          profile_id: string | null
          salon_id: string | null
          shipping: number
          shipping_label_url: string | null
          shipping_zone: string | null
          status: Database["public"]["Enums"]["order_status"]
          stripe_session_id: string | null
          subtotal: number
          tax: number
          technician_name: string | null
          tier_discount_applied: string | null
          tier_discount_percent: number | null
          total: number
          tracking_number: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number
          auto_redeem_points?: boolean
          balance_due?: number
          created_at?: string
          created_by?: string | null
          customer_address?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          discount_amount?: number | null
          discount_code?: string | null
          flag_reason?: string | null
          id?: string
          invoice_number?: string | null
          notes?: string | null
          order_date?: string
          points_earned?: number | null
          points_redeemed?: number | null
          profile_id?: string | null
          salon_id?: string | null
          shipping?: number
          shipping_label_url?: string | null
          shipping_zone?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          stripe_session_id?: string | null
          subtotal?: number
          tax?: number
          technician_name?: string | null
          tier_discount_applied?: string | null
          tier_discount_percent?: number | null
          total?: number
          tracking_number?: string | null
          updated_at?: string
        }
        Update: {
          amount_paid?: number
          auto_redeem_points?: boolean
          balance_due?: number
          created_at?: string
          created_by?: string | null
          customer_address?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          discount_amount?: number | null
          discount_code?: string | null
          flag_reason?: string | null
          id?: string
          invoice_number?: string | null
          notes?: string | null
          order_date?: string
          points_earned?: number | null
          points_redeemed?: number | null
          profile_id?: string | null
          salon_id?: string | null
          shipping?: number
          shipping_label_url?: string | null
          shipping_zone?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          stripe_session_id?: string | null
          subtotal?: number
          tax?: number
          technician_name?: string | null
          tier_discount_applied?: string | null
          tier_discount_percent?: number | null
          total?: number
          tracking_number?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_payouts: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          location_id: string
          notes: string | null
          our_share: number
          paid_at: string
          partner_share: number
          period_end: string
          period_start: string
          sale_lines: Json | null
          total_sales: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          location_id: string
          notes?: string | null
          our_share?: number
          paid_at?: string
          partner_share?: number
          period_end: string
          period_start: string
          sale_lines?: Json | null
          total_sales?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          location_id?: string
          notes?: string | null
          our_share?: number
          paid_at?: string
          partner_share?: number
          period_end?: string
          period_start?: string
          sale_lines?: Json | null
          total_sales?: number
        }
        Relationships: [
          {
            foreignKeyName: "partner_payouts_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "stock_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      password_reset_tokens: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          id: string
          token: string
          used: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          expires_at: string
          id?: string
          token: string
          used?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          token?: string
          used?: boolean
          user_id?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          id: string
          method: string
          notes: string | null
          order_id: string
          paid_at: string
          reference: string | null
          salon_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          id?: string
          method?: string
          notes?: string | null
          order_id: string
          paid_at?: string
          reference?: string | null
          salon_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          method?: string
          notes?: string | null
          order_id?: string
          paid_at?: string
          reference?: string | null
          salon_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          created_at: string
          display_order: number
          id: string
          image_url: string
          product_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          image_url: string
          product_id: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_sibling_groups: {
        Row: {
          created_at: string | null
          id: string
          name: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          name?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string | null
        }
        Relationships: []
      }
      product_stock: {
        Row: {
          id: string
          location_id: string
          product_id: string
          quantity: number
          reserved: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          location_id: string
          product_id: string
          quantity?: number
          reserved?: number
          updated_at?: string
        }
        Update: {
          id?: string
          location_id?: string
          product_id?: string
          quantity?: number
          reserved?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_stock_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "stock_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_stock_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      production_orders: {
        Row: {
          amount_spent: number
          attachments: NonNullable<Json>
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          order_date: string
          product_id: string | null
          product_name: string | null
          quantity: number
          sku: string | null
          supplier_name: string | null
          supplier_sku: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_spent?: number
          attachments?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          order_date?: string
          product_id?: string | null
          product_name?: string | null
          quantity?: number
          sku?: string | null
          supplier_name?: string | null
          supplier_sku?: string | null
          updated_at?: string
        }
        Update: {
          amount_spent?: number
          attachments?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          order_date?: string
          product_id?: string | null
          product_name?: string | null
          quantity?: number
          sku?: string | null
          supplier_name?: string | null
          supplier_sku?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "production_orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          bit_type: string | null
          category: string
          category_attributes: Json | null
          cost_usd: number | null
          created_at: string
          description: string | null
          direction: string | null
          grit: string | null
          hidden_from_store: boolean
          id: string
          image_url: string | null
          is_parent: boolean
          material: string | null
          name: string
          parent_product_id: string | null
          price_usd: number
          reorder_level: number | null
          salon_price_usd: number | null
          shape: string | null
          sibling_group_id: string | null
          sku: string
          stock_on_hand: number | null
          stock_reserved: number | null
          supplier: string | null
          supplier_sku: string | null
          unit: string | null
          updated_at: string
          variant_name: string | null
          wholesale_price_usd: number | null
        }
        ComputedFields: never
        Insert: {
          bit_type?: string | null
          category: string
          category_attributes?: Json | null
          cost_usd?: number | null
          created_at?: string
          description?: string | null
          direction?: string | null
          grit?: string | null
          hidden_from_store?: boolean
          id?: string
          image_url?: string | null
          is_parent?: boolean
          material?: string | null
          name: string
          parent_product_id?: string | null
          price_usd: number
          reorder_level?: number | null
          salon_price_usd?: number | null
          shape?: string | null
          sibling_group_id?: string | null
          sku: string
          stock_on_hand?: number | null
          stock_reserved?: number | null
          supplier?: string | null
          supplier_sku?: string | null
          unit?: string | null
          updated_at?: string
          variant_name?: string | null
          wholesale_price_usd?: number | null
        }
        Update: {
          bit_type?: string | null
          category?: string
          category_attributes?: Json | null
          cost_usd?: number | null
          created_at?: string
          description?: string | null
          direction?: string | null
          grit?: string | null
          hidden_from_store?: boolean
          id?: string
          image_url?: string | null
          is_parent?: boolean
          material?: string | null
          name?: string
          parent_product_id?: string | null
          price_usd?: number
          reorder_level?: number | null
          salon_price_usd?: number | null
          shape?: string | null
          sibling_group_id?: string | null
          sku?: string
          stock_on_hand?: number | null
          stock_reserved?: number | null
          supplier?: string | null
          supplier_sku?: string | null
          unit?: string | null
          updated_at?: string
          variant_name?: string | null
          wholesale_price_usd?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "products_parent_product_id_fkey"
            columns: ["parent_product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_sibling_group_id_fkey"
            columns: ["sibling_group_id"]
            isOneToOne: false
            referencedRelation: "product_sibling_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          loyalty_points: number | null
          phone: string | null
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name: string
          id: string
          loyalty_points?: number | null
          phone?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          loyalty_points?: number | null
          phone?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          browser: string | null
          created_at: string
          device_name: string | null
          device_type: string | null
          endpoint: string
          id: string
          last_seen_at: string
          os: string | null
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          browser?: string | null
          created_at?: string
          device_name?: string | null
          device_type?: string | null
          endpoint: string
          id?: string
          last_seen_at?: string
          os?: string | null
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          browser?: string | null
          created_at?: string
          device_name?: string | null
          device_type?: string | null
          endpoint?: string
          id?: string
          last_seen_at?: string
          os?: string | null
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      referral_commissions: {
        Row: {
          commission_amount: number
          commission_rate: number
          created_at: string
          customer_id: string
          id: string
          order_id: string
          order_subtotal: number
          paid_at: string | null
          referrer_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          commission_amount?: number
          commission_rate?: number
          created_at?: string
          customer_id: string
          id?: string
          order_id: string
          order_subtotal?: number
          paid_at?: string | null
          referrer_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          commission_amount?: number
          commission_rate?: number
          created_at?: string
          customer_id?: string
          id?: string
          order_id?: string
          order_subtotal?: number
          paid_at?: string | null
          referrer_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_commissions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_commissions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_commissions_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrers"
            referencedColumns: ["id"]
          },
        ]
      }
      referrers: {
        Row: {
          commission_rate: number
          created_at: string
          email: string | null
          id: string
          instagram: string | null
          linked_profile_id: string | null
          name: string
          phone: string | null
          referral_code: string
          status: string
          total_commission: number
          total_referred: number
          total_revenue: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          commission_rate?: number
          created_at?: string
          email?: string | null
          id?: string
          instagram?: string | null
          linked_profile_id?: string | null
          name: string
          phone?: string | null
          referral_code: string
          status?: string
          total_commission?: number
          total_referred?: number
          total_revenue?: number
          updated_at?: string
        }
        Update: {
          commission_rate?: number
          created_at?: string
          email?: string | null
          id?: string
          instagram?: string | null
          linked_profile_id?: string | null
          name?: string
          phone?: string | null
          referral_code?: string
          status?: string
          total_commission?: number
          total_referred?: number
          total_revenue?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrers_linked_profile_id_fkey"
            columns: ["linked_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      return_items: {
        Row: {
          created_at: string
          id: string
          line_total: number
          order_item_id: string | null
          product_id: string
          quantity: number
          return_id: string
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          line_total?: number
          order_item_id?: string | null
          product_id: string
          quantity: number
          return_id: string
          unit_price?: number
        }
        Update: {
          created_at?: string
          id?: string
          line_total?: number
          order_item_id?: string | null
          product_id?: string
          quantity?: number
          return_id?: string
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "return_items_return_id_fkey"
            columns: ["return_id"]
            isOneToOne: false
            referencedRelation: "returns"
            referencedColumns: ["id"]
          },
        ]
      }
      returns: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          order_id: string
          reason: string | null
          refund_amount: number
          refund_method: string
          salon_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          order_id: string
          reason?: string | null
          refund_amount?: number
          refund_method: string
          salon_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          order_id?: string
          reason?: string | null
          refund_amount?: number
          refund_method?: string
          salon_id?: string | null
        }
        Relationships: []
      }
      salon_credits: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          reference_id: string | null
          salon_id: string
          source: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          reference_id?: string | null
          salon_id: string
          source?: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          reference_id?: string | null
          salon_id?: string
          source?: string
        }
        Relationships: []
      }
      salon_visits: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          order_id: string | null
          salon_id: string
          visit_type: string
          visited_at: string
          visited_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          order_id?: string | null
          salon_id: string
          visit_type?: string
          visited_at?: string
          visited_by?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          order_id?: string | null
          salon_id?: string
          visit_type?: string
          visited_at?: string
          visited_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "salon_visits_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salon_visits_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salon_visits_visited_by_fkey"
            columns: ["visited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      salons: {
        Row: {
          address: string | null
          city: string | null
          contact_name: string | null
          created_at: string
          email: string | null
          id: string
          is_active: boolean
          logo_url: string | null
          name: string
          notes: string | null
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          city?: string | null
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      shipping_settings: {
        Row: {
          created_at: string
          default_height_in: number
          default_length_in: number
          default_weight_oz: number
          default_width_in: number
          from_city: string
          from_email: string
          from_name: string
          from_phone: string
          from_state: string
          from_street1: string
          from_zip: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_height_in?: number
          default_length_in?: number
          default_weight_oz?: number
          default_width_in?: number
          from_city?: string
          from_email?: string
          from_name?: string
          from_phone?: string
          from_state?: string
          from_street1?: string
          from_zip?: string
          id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_height_in?: number
          default_length_in?: number
          default_weight_oz?: number
          default_width_in?: number
          from_city?: string
          from_email?: string
          from_name?: string
          from_phone?: string
          from_state?: string
          from_street1?: string
          from_zip?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      sku_copy_import_20261227: {
        Row: {
          before_product: Json | null
          description: string
          name: string
          shape: string
          sku: string
        }
        ComputedFields: never
        Insert: {
          before_product?: Json | null
          description: string
          name: string
          shape: string
          sku: string
        }
        Update: {
          before_product?: Json | null
          description?: string
          name?: string
          shape?: string
          sku?: string
        }
        Relationships: []
      }
      sku_copy_import_20261228: {
        Row: {
          before_product: Json | null
          clear_bristle: boolean
          description: string | null
          description_if_empty: boolean
          name: string | null
          shape: string | null
          sku: string
        }
        ComputedFields: never
        Insert: {
          before_product?: Json | null
          clear_bristle?: boolean
          description?: string | null
          description_if_empty?: boolean
          name?: string | null
          shape?: string | null
          sku: string
        }
        Update: {
          before_product?: Json | null
          clear_bristle?: boolean
          description?: string | null
          description_if_empty?: boolean
          name?: string | null
          shape?: string | null
          sku?: string
        }
        Relationships: []
      }
      sku_shape_import_20261227: {
        Row: {
          before_product: Json | null
          description: string | null
          name: string | null
          shape: string | null
          sku: string
        }
        ComputedFields: never
        Insert: {
          before_product?: Json | null
          description?: string | null
          name?: string | null
          shape?: string | null
          sku: string
        }
        Update: {
          before_product?: Json | null
          description?: string | null
          name?: string | null
          shape?: string | null
          sku?: string
        }
        Relationships: []
      }
      stock_locations: {
        Row: {
          assigned_user_id: string | null
          created_at: string
          id: string
          is_active: boolean
          is_default: boolean
          logo_url: string | null
          name: string
          notes: string | null
          salon_id: string | null
          supply_store_id: string | null
          type: Database["public"]["Enums"]["location_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_user_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          logo_url?: string | null
          name: string
          notes?: string | null
          salon_id?: string | null
          supply_store_id?: string | null
          type?: Database["public"]["Enums"]["location_type"]
          updated_at?: string
        }
        Update: {
          assigned_user_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          logo_url?: string | null
          name?: string
          notes?: string | null
          salon_id?: string | null
          supply_store_id?: string | null
          type?: Database["public"]["Enums"]["location_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_locations_assigned_user_id_fkey"
            columns: ["assigned_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_locations_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_locations_supply_store_id_fkey"
            columns: ["supply_store_id"]
            isOneToOne: false
            referencedRelation: "supply_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          created_at: string
          created_by: string | null
          from_location_id: string | null
          id: string
          movement_type: Database["public"]["Enums"]["movement_type"]
          product_id: string
          quantity: number
          reason: string | null
          reference_id: string | null
          reference_type: string | null
          to_location_id: string | null
          unit_cost: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          from_location_id?: string | null
          id?: string
          movement_type: Database["public"]["Enums"]["movement_type"]
          product_id: string
          quantity: number
          reason?: string | null
          reference_id?: string | null
          reference_type?: string | null
          to_location_id?: string | null
          unit_cost?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          from_location_id?: string | null
          id?: string
          movement_type?: Database["public"]["Enums"]["movement_type"]
          product_id?: string
          quantity?: number
          reason?: string | null
          reference_id?: string | null
          reference_type?: string | null
          to_location_id?: string | null
          unit_cost?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_from_location_id_fkey"
            columns: ["from_location_id"]
            isOneToOne: false
            referencedRelation: "stock_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_to_location_id_fkey"
            columns: ["to_location_id"]
            isOneToOne: false
            referencedRelation: "stock_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      storefront_daily_history: {
        Row: {
          date: string
          page_views: number
          source: string
          visits: number
        }
        ComputedFields: never
        Insert: {
          date: string
          page_views: number
          source?: string
          visits: number
        }
        Update: {
          date?: string
          page_views?: number
          source?: string
          visits?: number
        }
        Relationships: []
      }
      storefront_page_views: {
        Row: {
          created_at: string
          device_type: string | null
          id: string
          path: string
          referrer_host: string | null
          session_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_type?: string | null
          id?: string
          path: string
          referrer_host?: string | null
          session_id: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          device_type?: string | null
          id?: string
          path?: string
          referrer_host?: string | null
          session_id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      supply_store_products: {
        Row: {
          created_at: string
          discount_percent_override: number | null
          id: string
          markup_percent_override: number | null
          notes: string | null
          product_id: string
          supply_store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discount_percent_override?: number | null
          id?: string
          markup_percent_override?: number | null
          notes?: string | null
          product_id: string
          supply_store_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          discount_percent_override?: number | null
          id?: string
          markup_percent_override?: number | null
          notes?: string | null
          product_id?: string
          supply_store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "supply_store_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supply_store_products_supply_store_id_fkey"
            columns: ["supply_store_id"]
            isOneToOne: false
            referencedRelation: "supply_stores"
            referencedColumns: ["id"]
          },
        ]
      }
      supply_stores: {
        Row: {
          address: string | null
          city: string | null
          contact_name: string | null
          created_at: string
          default_discount_percent: number
          default_markup_percent: number
          email: string | null
          id: string
          instagram: string | null
          latitude: number | null
          logo_url: string | null
          longitude: number | null
          name: string
          notes: string | null
          phone: string | null
          status: string
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          contact_name?: string | null
          created_at?: string
          default_discount_percent?: number
          default_markup_percent?: number
          email?: string | null
          id?: string
          instagram?: string | null
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          name: string
          notes?: string | null
          phone?: string | null
          status?: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          contact_name?: string | null
          created_at?: string
          default_discount_percent?: number
          default_markup_percent?: number
          email?: string | null
          id?: string
          instagram?: string | null
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          name?: string
          notes?: string | null
          phone?: string | null
          status?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      tax_settings: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          tax_name: string
          tax_rate: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          tax_name?: string
          tax_rate?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          tax_name?: string
          tax_rate?: number
          updated_at?: string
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
        Relationships: [
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_sessions: {
        Row: {
          browser: string | null
          created_at: string
          device_name: string | null
          device_type: string | null
          id: string
          ip_address: string | null
          last_seen_at: string
          location: string | null
          os: string | null
          session_token: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          browser?: string | null
          created_at?: string
          device_name?: string | null
          device_type?: string | null
          id?: string
          ip_address?: string | null
          last_seen_at?: string
          location?: string | null
          os?: string | null
          session_token: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          browser?: string | null
          created_at?: string
          device_name?: string | null
          device_type?: string | null
          id?: string
          ip_address?: string | null
          last_seen_at?: string
          location?: string | null
          os?: string | null
          session_token?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_tiers: {
        Row: {
          created_at: string | null
          current_tier: string | null
          id: string
          monthly_spend: number | null
          spend_month: string | null
          tier_discount_percent: number | null
          tier_valid_until: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          current_tier?: string | null
          id?: string
          monthly_spend?: number | null
          spend_month?: string | null
          tier_discount_percent?: number | null
          tier_valid_until?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          current_tier?: string | null
          id?: string
          monthly_spend?: number | null
          spend_month?: string | null
          tier_discount_percent?: number | null
          tier_valid_until?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_bulk_product_discount: {
        Args: {
          p_categories?: string[]
          p_discount_percent: number
          p_name: string
        }
        Returns: {
          product_count: number
          sale_id: string
        }[]
      }
      create_ambassador_shipment: {
        Args: {
          p_ambassador_id: string
          p_items: Json
          p_notes?: string
          p_ship_to?: string
        }
        Returns: string
      }
      end_bulk_product_discount: {
        Args: { p_sale_id: string }
        Returns: number
      }
      get_active_bulk_product_discounts: {
        Args: Record<PropertyKey, never>
        Returns: {
          discount_percent: number
          original_price: number
          product_id: string
          sale_name: string
          sale_price: number
        }[]
      }
      get_partner_sale_lines: {
        Args: { p_location_id: string }
        Returns: Json[]
      }
      is_manager: { Args: Record<PropertyKey, never>; Returns: boolean }
      mark_partner_sales_paid: {
        Args: {
          p_end?: string
          p_expected_sales?: number
          p_location_id: string
          p_start?: string
        }
        Returns: string
      }
      redeem_discount_code: {
        Args: {
          p_code: string
          p_order_amount?: number
          p_order_id?: string
          p_user_id: string
        }
        Returns: {
          discount_percent: number
          reason: string
          success: boolean
        }[]
      }
      validate_discount_code: {
        Args: { p_code: string; p_order_amount?: number; p_user_id?: string }
        Returns: {
          already_used: boolean
          code: string
          code_id: string
          discount_percent: number
          is_valid: boolean
          one_per_user: boolean
          reason: string
        }[]
      }
      validate_referral_code: {
        Args: { code: string }
        Returns: {
          commission_rate: number
          customer_discount_rate: number
          is_valid: boolean
          referral_code: string
          referrer_id: string
          referrer_name: string
          status: string
        }[]
      }
    }
    Enums: {
      app_role: "Owner" | "Sales Rep" | "Customer"
      location_type:
        | "warehouse"
        | "fba"
        | "consignment"
        | "driver"
        | "tiktok"
        | "partner"
      movement_type:
        | "receive"
        | "transfer"
        | "sale"
        | "adjustment"
        | "return"
        | "initial"
      order_status: "Draft" | "Confirmed" | "Shipped" | "Delivered" | "Paid"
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
      app_role: ["Owner", "Sales Rep", "Customer"],
      location_type: [
        "warehouse",
        "fba",
        "consignment",
        "driver",
        "tiktok",
        "partner",
      ],
      movement_type: [
        "receive",
        "transfer",
        "sale",
        "adjustment",
        "return",
        "initial",
      ],
      order_status: ["Draft", "Confirmed", "Shipped", "Delivered", "Paid"],
    },
  },
} as const
