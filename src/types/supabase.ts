export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          display_name: string | null
          phone_number: string | null
          avatar_url: string | null
          address: string | null
          roles: string[]
          locality_id: string
          seller_business_name: string | null
          seller_description: string | null
          seller_reputation: number | null
          seller_is_active: boolean
          mp_access_token: string | null
          mp_refresh_token: string | null
          mp_user_id: string | null
          delivery_is_active: boolean
          delivery_reputation: number | null
          delivery_vehicle_type: string | null
          buyer_reputation: number | null
          created_at: string
          updated_at: string
          seller_profile: Json | null
          buyer_profile: Json | null
        }
        Insert: {
          id: string
          email: string
          display_name?: string | null
          phone_number?: string | null
          avatar_url?: string | null
          address?: string | null
          roles?: string[]
          locality_id?: string
          seller_business_name?: string | null
          seller_description?: string | null
          seller_reputation?: number | null
          seller_is_active?: boolean
          mp_access_token?: string | null
          mp_refresh_token?: string | null
          mp_user_id?: string | null
          delivery_is_active?: boolean
          delivery_reputation?: number | null
          delivery_vehicle_type?: string | null
          buyer_reputation?: number | null
          created_at?: string
          updated_at?: string
          seller_profile?: Json | null
          buyer_profile?: Json | null
        }
        Update: {
          id?: string
          email?: string
          display_name?: string | null
          phone_number?: string | null
          avatar_url?: string | null
          address?: string | null
          roles?: string[]
          locality_id?: string
          seller_business_name?: string | null
          seller_description?: string | null
          seller_reputation?: number | null
          seller_is_active?: boolean
          mp_access_token?: string | null
          mp_refresh_token?: string | null
          mp_user_id?: string | null
          delivery_is_active?: boolean
          delivery_reputation?: number | null
          delivery_vehicle_type?: string | null
          buyer_reputation?: number | null
          created_at?: string
          updated_at?: string
          seller_profile?: Json | null
          buyer_profile?: Json | null
        }
      }
      products: {
        Row: {
          id: string
          seller_id: string
          name: string
          description: string | null
          price: number
          category: string
          image_url: string | null
          is_active: boolean
          is_available: boolean
          stock: number | null
          locality_id: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          seller_id: string
          name: string
          description?: string | null
          price: number
          category: string
          image_url?: string | null
          is_active?: boolean
          is_available?: boolean
          stock?: number | null
          locality_id?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          seller_id?: string
          name?: string
          description?: string | null
          price?: number
          category?: string
          image_url?: string | null
          is_active?: boolean
          is_available?: boolean
          stock?: number | null
          locality_id?: string
          created_at?: string
          updated_at?: string
        }
      }
      orders: {
        Row: {
          id: string
          buyer_id: string
          buyer_name: string | null
          buyer_email: string | null
          seller_id: string
          delivery_person_id: string | null
          items: Json
          total_price: number
          delivery_address: string
          delivery_fee: number
          payment_method: string
          payment_status: string
          mp_payment_id: string | null
          status: string
          can_be_rated: boolean
          locality_id: string
          created_at: string
          updated_at: string
          accepted_at: string | null
          ready_at: string | null
          delivered_at: string | null
        }
        Insert: {
          id?: string
          buyer_id: string
          buyer_name?: string | null
          buyer_email?: string | null
          seller_id: string
          delivery_person_id?: string | null
          items: Json
          total_price: number
          delivery_address: string
          delivery_fee?: number
          payment_method: string
          payment_status?: string
          mp_payment_id?: string | null
          status?: string
          can_be_rated?: boolean
          locality_id?: string
          created_at?: string
          updated_at?: string
          accepted_at?: string | null
          ready_at?: string | null
          delivered_at?: string | null
        }
        Update: {
          id?: string
          buyer_id?: string
          buyer_name?: string | null
          buyer_email?: string | null
          seller_id?: string
          delivery_person_id?: string | null
          items?: Json
          total_price?: number
          delivery_address?: string
          delivery_fee?: number
          payment_method?: string
          payment_status?: string
          mp_payment_id?: string | null
          status?: string
          can_be_rated?: boolean
          locality_id?: string
          created_at?: string
          updated_at?: string
          accepted_at?: string | null
          ready_at?: string | null
          delivered_at?: string | null
        }
      }
      ratings: {
        Row: {
          id: string
          order_id: string
          rated_user_id: string
          rated_by_user_id: string
          role_of_rated_user: string
          rating: number
          comment: string | null
          locality_id: string
          created_at: string
        }
        Insert: {
          id?: string
          order_id: string
          rated_user_id: string
          rated_by_user_id: string
          role_of_rated_user: string
          rating: number
          comment?: string | null
          locality_id?: string
          created_at?: string
        }
        Update: {
          id?: string
          order_id?: string
          rated_user_id?: string
          rated_by_user_id?: string
          role_of_rated_user?: string
          rating?: number
          comment?: string | null
          locality_id?: string
          created_at?: string
        }
      }
      alerts: {
        Row: {
          id: string
          seller_id: string
          delivery_person_id: string | null
          delivery_address: string
          delivery_fee: number
          order_ids: string[]
          status: string
          locality_id: string
          created_at: string
          updated_at: string
          accepted_at: string | null
        }
        Insert: {
          id?: string
          seller_id: string
          delivery_person_id?: string | null
          delivery_address: string
          delivery_fee: number
          order_ids: string[]
          status?: string
          locality_id?: string
          created_at?: string
          updated_at?: string
          accepted_at?: string | null
        }
        Update: {
          id?: string
          seller_id?: string
          delivery_person_id?: string | null
          delivery_address?: string
          delivery_fee?: number
          order_ids?: string[]
          status?: string
          locality_id?: string
          created_at?: string
          updated_at?: string
          accepted_at?: string | null
        }
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          title: string
          message: string
          type: string
          metadata: Json | null
          is_read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          message: string
          type: string
          metadata?: Json | null
          is_read?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          message?: string
          type?: string
          metadata?: Json | null
          is_read?: boolean
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_active_sellers: {
        Args: {
          p_locality_id?: string
        }
        Returns: {
          id: string
          email: string
          display_name: string
          phone_number: string
          avatar_url: string
          seller_business_name: string
          seller_description: string
          seller_reputation: number
          locality_id: string
          created_at: string
        }[]
      }
      get_pending_alerts: {
        Args: {
          p_locality_id?: string
        }
        Returns: {
          id: string
          seller_id: string
          seller_business_name: string
          delivery_address: string
          delivery_fee: number
          order_ids: string[]
          locality_id: string
          created_at: string
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
  }
}
