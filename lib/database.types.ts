// Generated from the database schema. Regenerate after a migration; don't edit by hand:
// npx supabase gen types typescript --project-id <project-ref> > lib/database.types.ts
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      shipment_events: {
        Row: {
          id: number
          location: string
          note: string
          recorded_at: string
          recorded_by: string | null
          shipment_id: string
          status: Database["public"]["Enums"]["shipment_status"]
        }
        ComputedFields: never
        Insert: {
          id?: never
          location: string
          note?: string
          recorded_at?: string
          recorded_by?: string | null
          shipment_id: string
          status: Database["public"]["Enums"]["shipment_status"]
        }
        Update: {
          id?: never
          location?: string
          note?: string
          recorded_at?: string
          recorded_by?: string | null
          shipment_id?: string
          status?: Database["public"]["Enums"]["shipment_status"]
        }
        Relationships: [
          {
            foreignKeyName: "shipment_events_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      shipment_status_transitions: {
        Row: {
          from_status: Database["public"]["Enums"]["shipment_status"]
          to_status: Database["public"]["Enums"]["shipment_status"]
        }
        ComputedFields: never
        Insert: {
          from_status: Database["public"]["Enums"]["shipment_status"]
          to_status: Database["public"]["Enums"]["shipment_status"]
        }
        Update: {
          from_status?: Database["public"]["Enums"]["shipment_status"]
          to_status?: Database["public"]["Enums"]["shipment_status"]
        }
        Relationships: []
      }
      shipments: {
        Row: {
          contents: string
          created_at: string
          created_by: string | null
          customer_name: string
          destination: string
          id: string
          origin: string
          promised_on: string
          reams: number
          status: Database["public"]["Enums"]["shipment_status"]
          tracking_number: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contents: string
          created_at?: string
          created_by?: string | null
          customer_name: string
          destination: string
          id?: string
          origin: string
          promised_on: string
          reams: number
          status?: Database["public"]["Enums"]["shipment_status"]
          tracking_number?: string
          updated_at?: string
        }
        Update: {
          contents?: string
          created_at?: string
          created_by?: string | null
          customer_name?: string
          destination?: string
          id?: string
          origin?: string
          promised_on?: string
          reams?: number
          status?: Database["public"]["Enums"]["shipment_status"]
          tracking_number?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      shipment_status_counts: {
        Row: {
          status: Database["public"]["Enums"]["shipment_status"] | null
          total: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      create_shipment: {
        Args: {
          p_contents: string
          p_customer_name: string
          p_destination: string
          p_origin: string
          p_promised_on: string
          p_reams: number
        }
        Returns: {
          contents: string
          created_at: string
          created_by: string | null
          customer_name: string
          destination: string
          id: string
          origin: string
          promised_on: string
          reams: number
          status: Database["public"]["Enums"]["shipment_status"]
          tracking_number: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "shipments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      generate_tracking_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      record_shipment_status: {
        Args: {
          p_location: string
          p_note?: string
          p_shipment_id: string
          p_status: Database["public"]["Enums"]["shipment_status"]
        }
        Returns: undefined
      }
      track_shipment: { Args: { p_tracking_number: string }; Returns: Json }
    }
    Enums: {
      shipment_status:
        | "created"
        | "in_transit"
        | "delayed"
        | "missing"
        | "out_for_delivery"
        | "delivered"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

export const Constants = {
  public: {
    Enums: {
      shipment_status: [
        "created",
        "in_transit",
        "delayed",
        "missing",
        "out_for_delivery",
        "delivered",
      ],
    },
  },
} as const
