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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      admin_audit_log: {
        Row: {
          action: string
          admin_user_id: string
          created_at: string
          details: Json | null
          id: string
          target_user_id: string | null
        }
        Insert: {
          action: string
          admin_user_id: string
          created_at?: string
          details?: Json | null
          id?: string
          target_user_id?: string | null
        }
        Update: {
          action?: string
          admin_user_id?: string
          created_at?: string
          details?: Json | null
          id?: string
          target_user_id?: string | null
        }
        Relationships: []
      }
      appointments: {
        Row: {
          created_at: string
          doctor_id: string
          duration_minutes: number
          id: string
          mode: string
          notes: string | null
          patient_id: string
          reason: string | null
          scheduled_at: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          doctor_id: string
          duration_minutes?: number
          id?: string
          mode?: string
          notes?: string | null
          patient_id: string
          reason?: string | null
          scheduled_at: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          doctor_id?: string
          duration_minutes?: number
          id?: string
          mode?: string
          notes?: string | null
          patient_id?: string
          reason?: string | null
          scheduled_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors_public"
            referencedColumns: ["id"]
          },
        ]
      }
      assistant_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          role: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      blood_donors: {
        Row: {
          age: number
          blood_group: string
          city: string | null
          created_at: string
          gender: string
          id: string
          name: string
          phone: string
          pin_code: string
          user_id: string | null
        }
        Insert: {
          age: number
          blood_group: string
          city?: string | null
          created_at?: string
          gender: string
          id?: string
          name: string
          phone: string
          pin_code: string
          user_id?: string | null
        }
        Update: {
          age?: number
          blood_group?: string
          city?: string | null
          created_at?: string
          gender?: string
          id?: string
          name?: string
          phone?: string
          pin_code?: string
          user_id?: string | null
        }
        Relationships: []
      }
      blood_receivers: {
        Row: {
          created_at: string
          gender: string
          id: string
          name: string
          phone: string
          pin_code: string
          required_blood_group: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          gender: string
          id?: string
          name: string
          phone: string
          pin_code: string
          required_blood_group: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          gender?: string
          id?: string
          name?: string
          phone?: string
          pin_code?: string
          required_blood_group?: string
          user_id?: string | null
        }
        Relationships: []
      }
      caregiver_permissions: {
        Row: {
          can_book_appointments: boolean
          can_delete_medicines: boolean | null
          can_manage_medicines: boolean
          can_manage_vault: boolean
          can_receive_sos: boolean
          can_view_medicines: boolean
          can_view_reminders: boolean
          can_view_vault: boolean
          caregiver_id: string
          created_at: string
          id: string
          owner_id: string
          updated_at: string
        }
        Insert: {
          can_book_appointments?: boolean
          can_delete_medicines?: boolean | null
          can_manage_medicines?: boolean
          can_manage_vault?: boolean
          can_receive_sos?: boolean
          can_view_medicines?: boolean
          can_view_reminders?: boolean
          can_view_vault?: boolean
          caregiver_id: string
          created_at?: string
          id?: string
          owner_id: string
          updated_at?: string
        }
        Update: {
          can_book_appointments?: boolean
          can_delete_medicines?: boolean | null
          can_manage_medicines?: boolean
          can_manage_vault?: boolean
          can_receive_sos?: boolean
          can_view_medicines?: boolean
          can_view_reminders?: boolean
          can_view_vault?: boolean
          caregiver_id?: string
          created_at?: string
          id?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      doctors: {
        Row: {
          available: boolean
          avatar_url: string | null
          bio: string | null
          city: string | null
          clinic_name: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          phone: string | null
          qualifications: string | null
          rating: number | null
          specialty: string
          updated_at: string
          user_id: string | null
          years_experience: number | null
        }
        Insert: {
          available?: boolean
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          clinic_name?: string | null
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          phone?: string | null
          qualifications?: string | null
          rating?: number | null
          specialty: string
          updated_at?: string
          user_id?: string | null
          years_experience?: number | null
        }
        Update: {
          available?: boolean
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          clinic_name?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          qualifications?: string | null
          rating?: number | null
          specialty?: string
          updated_at?: string
          user_id?: string | null
          years_experience?: number | null
        }
        Relationships: []
      }
      family_activity_log: {
        Row: {
          action: string
          connection_id: string
          created_at: string
          details: Json
          id: string
          performed_by: string
        }
        Insert: {
          action: string
          connection_id: string
          created_at?: string
          details?: Json
          id?: string
          performed_by: string
        }
        Update: {
          action?: string
          connection_id?: string
          created_at?: string
          details?: Json
          id?: string
          performed_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_activity_log_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "family_connections"
            referencedColumns: ["id"]
          },
        ]
      }
      family_blocklist: {
        Row: {
          blocked_user_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          blocked_user_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          blocked_user_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      family_connections: {
        Row: {
          admin_id: string
          created_at: string
          id: string
          member_id: string
          permissions: Json
          relationship: string
          status: string
          updated_at: string
        }
        Insert: {
          admin_id: string
          created_at?: string
          id?: string
          member_id: string
          permissions?: Json
          relationship?: string
          status?: string
          updated_at?: string
        }
        Update: {
          admin_id?: string
          created_at?: string
          id?: string
          member_id?: string
          permissions?: Json
          relationship?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      family_groups: {
        Row: {
          code: string
          created_at: string
          id: string
          name: string
          owner_id: string
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          name?: string
          owner_id: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      family_invites: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          code: string
          created_at: string
          created_by: string
          expires_at: string
          group_id: string
          id: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          code: string
          created_at?: string
          created_by: string
          expires_at?: string
          group_id: string
          id?: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          code?: string
          created_at?: string
          created_by?: string
          expires_at?: string
          group_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_invites_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "family_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      family_members: {
        Row: {
          can_manage_meds: boolean
          can_receive_sos: boolean
          can_view_vault: boolean
          created_at: string
          display_name: string | null
          group_id: string
          id: string
          role: Database["public"]["Enums"]["family_role"]
          updated_at: string
          user_id: string
        }
        Insert: {
          can_manage_meds?: boolean
          can_receive_sos?: boolean
          can_view_vault?: boolean
          created_at?: string
          display_name?: string | null
          group_id: string
          id?: string
          role?: Database["public"]["Enums"]["family_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          can_manage_meds?: boolean
          can_receive_sos?: boolean
          can_view_vault?: boolean
          created_at?: string
          display_name?: string | null
          group_id?: string
          id?: string
          role?: Database["public"]["Enums"]["family_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "family_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      favorites: {
        Row: {
          ai_result: Json | null
          created_at: string
          id: string
          medicine_name: string
          user_id: string
        }
        Insert: {
          ai_result?: Json | null
          created_at?: string
          id?: string
          medicine_name: string
          user_id: string
        }
        Update: {
          ai_result?: Json | null
          created_at?: string
          id?: string
          medicine_name?: string
          user_id?: string
        }
        Relationships: []
      }
      feedback: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          image_url: string | null
          rating: number
          user_id: string | null
        }
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          rating: number
          user_id?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          rating?: number
          user_id?: string | null
        }
        Relationships: []
      }
      medicine_doses: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          owner_id: string
          schedule_id: string
          scheduled_at: string
          status: string
          taken_at: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          owner_id: string
          schedule_id: string
          scheduled_at: string
          status?: string
          taken_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          owner_id?: string
          schedule_id?: string
          scheduled_at?: string
          status?: string
          taken_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "medicine_doses_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "medicine_schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      medicine_schedules: {
        Row: {
          afternoon: boolean | null
          created_at: string
          created_by: string
          doctor_name: string | null
          dosage: string | null
          duration_days: number | null
          end_date: string | null
          evening: boolean | null
          exact_times: string[] | null
          food_relation: string | null
          id: string
          instructions: string | null
          medicine_name: string
          medicine_type: string | null
          morning: boolean | null
          night: boolean | null
          notes: string | null
          owner_id: string
          purpose: string | null
          quantity: number | null
          reminder_frequency_min: number | null
          repeat_schedule: string | null
          start_date: string
          status: string
          strength: string | null
          updated_at: string
        }
        Insert: {
          afternoon?: boolean | null
          created_at?: string
          created_by: string
          doctor_name?: string | null
          dosage?: string | null
          duration_days?: number | null
          end_date?: string | null
          evening?: boolean | null
          exact_times?: string[] | null
          food_relation?: string | null
          id?: string
          instructions?: string | null
          medicine_name: string
          medicine_type?: string | null
          morning?: boolean | null
          night?: boolean | null
          notes?: string | null
          owner_id: string
          purpose?: string | null
          quantity?: number | null
          reminder_frequency_min?: number | null
          repeat_schedule?: string | null
          start_date?: string
          status?: string
          strength?: string | null
          updated_at?: string
        }
        Update: {
          afternoon?: boolean | null
          created_at?: string
          created_by?: string
          doctor_name?: string | null
          dosage?: string | null
          duration_days?: number | null
          end_date?: string | null
          evening?: boolean | null
          exact_times?: string[] | null
          food_relation?: string | null
          id?: string
          instructions?: string | null
          medicine_name?: string
          medicine_type?: string | null
          morning?: boolean | null
          night?: boolean | null
          notes?: string | null
          owner_id?: string
          purpose?: string | null
          quantity?: number | null
          reminder_frequency_min?: number | null
          repeat_schedule?: string | null
          start_date?: string
          status?: string
          strength?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      medicines: {
        Row: {
          active: boolean
          created_at: string
          dosage: string | null
          duration_days: number
          expiry: string | null
          frequency: string
          id: string
          name: string
          notes: string | null
          schedule: Json
          stock: number
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          dosage?: string | null
          duration_days?: number
          expiry?: string | null
          frequency?: string
          id?: string
          name: string
          notes?: string | null
          schedule?: Json
          stock?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          dosage?: string | null
          duration_days?: number
          expiry?: string | null
          frequency?: string
          id?: string
          name?: string
          notes?: string | null
          schedule?: Json
          stock?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          meta: Json | null
          read: boolean
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          meta?: Json | null
          read?: boolean
          title: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          meta?: Json | null
          read?: boolean
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: []
      }
      payment_requests: {
        Row: {
          amount: number
          created_at: string
          currency: string
          id: string
          notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          txn_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          txn_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          txn_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          blood_group: string | null
          country: string | null
          created_at: string
          date_of_birth: string | null
          family_id: string | null
          full_name: string | null
          gender: string | null
          height: number | null
          id: string
          medical_conditions: string | null
          onboarding_complete: boolean
          phone: string | null
          plan: string
          plan_activated_at: string | null
          preferred_language: string | null
          updated_at: string
          user_id: string
          weight: number | null
        }
        Insert: {
          avatar_url?: string | null
          blood_group?: string | null
          country?: string | null
          created_at?: string
          date_of_birth?: string | null
          family_id?: string | null
          full_name?: string | null
          gender?: string | null
          height?: number | null
          id?: string
          medical_conditions?: string | null
          onboarding_complete?: boolean
          phone?: string | null
          plan?: string
          plan_activated_at?: string | null
          preferred_language?: string | null
          updated_at?: string
          user_id: string
          weight?: number | null
        }
        Update: {
          avatar_url?: string | null
          blood_group?: string | null
          country?: string | null
          created_at?: string
          date_of_birth?: string | null
          family_id?: string | null
          full_name?: string | null
          gender?: string | null
          height?: number | null
          id?: string
          medical_conditions?: string | null
          onboarding_complete?: boolean
          phone?: string | null
          plan?: string
          plan_activated_at?: string | null
          preferred_language?: string | null
          updated_at?: string
          user_id?: string
          weight?: number | null
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          call_count: number
          function_name: string
          id: string
          user_id: string
          window_start: string
        }
        Insert: {
          call_count?: number
          function_name: string
          id?: string
          user_id: string
          window_start?: string
        }
        Update: {
          call_count?: number
          function_name?: string
          id?: string
          user_id?: string
          window_start?: string
        }
        Relationships: []
      }
      reminder_history: {
        Row: {
          channel: string
          created_at: string
          delivery_status: string
          id: string
          medicine_name: string | null
          message: string | null
          recipient_id: string
          scheduled_for: string | null
          sender_id: string
        }
        Insert: {
          channel?: string
          created_at?: string
          delivery_status?: string
          id?: string
          medicine_name?: string | null
          message?: string | null
          recipient_id: string
          scheduled_for?: string | null
          sender_id: string
        }
        Update: {
          channel?: string
          created_at?: string
          delivery_status?: string
          id?: string
          medicine_name?: string | null
          message?: string | null
          recipient_id?: string
          scheduled_for?: string | null
          sender_id?: string
        }
        Relationships: []
      }
      reminders: {
        Row: {
          acted_at: string | null
          created_at: string
          due_at: string
          id: string
          medicine_id: string
          status: Database["public"]["Enums"]["reminder_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          acted_at?: string | null
          created_at?: string
          due_at: string
          id?: string
          medicine_id: string
          status?: Database["public"]["Enums"]["reminder_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          acted_at?: string | null
          created_at?: string
          due_at?: string
          id?: string
          medicine_id?: string
          status?: Database["public"]["Enums"]["reminder_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminders_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
        ]
      }
      retired_family_ids: {
        Row: {
          family_id: string
          id: string
          retired_at: string
        }
        Insert: {
          family_id: string
          id?: string
          retired_at?: string
        }
        Update: {
          family_id?: string
          id?: string
          retired_at?: string
        }
        Relationships: []
      }
      roadmap_progress: {
        Row: {
          created_at: string
          id: string
          item_key: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          item_key: string
          status: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_key?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      search_history: {
        Row: {
          ai_result: Json | null
          id: string
          medicine_name: string
          searched_at: string
          user_id: string
        }
        Insert: {
          ai_result?: Json | null
          id?: string
          medicine_name: string
          searched_at?: string
          user_id: string
        }
        Update: {
          ai_result?: Json | null
          id?: string
          medicine_name?: string
          searched_at?: string
          user_id?: string
        }
        Relationships: []
      }
      search_logs: {
        Row: {
          created_at: string
          id: string
          query: string
          search_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          query: string
          search_type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          query?: string
          search_type?: string
          user_id?: string
        }
        Relationships: []
      }
      sos_events: {
        Row: {
          created_at: string
          event_type: string
          group_id: string | null
          id: string
          latitude: number | null
          longitude: number | null
          message: string | null
          recipients_count: number
          resolved_at: string | null
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          event_type?: string
          group_id?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          message?: string | null
          recipients_count?: number
          resolved_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          group_id?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          message?: string | null
          recipients_count?: number
          resolved_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sos_events_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "family_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vault_documents: {
        Row: {
          category: string
          created_at: string
          group_id: string | null
          id: string
          mime_type: string | null
          notes: string | null
          shared_with_family: boolean
          size_bytes: number | null
          storage_path: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          created_at?: string
          group_id?: string | null
          id?: string
          mime_type?: string | null
          notes?: string | null
          shared_with_family?: boolean
          size_bytes?: number | null
          storage_path: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          group_id?: string | null
          id?: string
          mime_type?: string | null
          notes?: string | null
          shared_with_family?: boolean
          size_bytes?: number | null
          storage_path?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vault_documents_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "family_groups"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      doctors_public: {
        Row: {
          available: boolean | null
          bio: string | null
          city: string | null
          clinic_name: string | null
          created_at: string | null
          full_name: string | null
          id: string | null
          rating: number | null
          specialty: string | null
          updated_at: string | null
          user_id: string | null
          years_experience: number | null
        }
        Insert: {
          available?: boolean | null
          bio?: string | null
          city?: string | null
          clinic_name?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string | null
          rating?: number | null
          specialty?: string | null
          updated_at?: string | null
          user_id?: string | null
          years_experience?: number | null
        }
        Update: {
          available?: boolean | null
          bio?: string | null
          city?: string | null
          clinic_name?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string | null
          rating?: number | null
          specialty?: string | null
          updated_at?: string | null
          user_id?: string | null
          years_experience?: number | null
        }
        Relationships: []
      }
      family_id_directory: {
        Row: {
          avatar_url: string | null
          family_id: string | null
          full_name: string | null
          user_id: string | null
        }
        Insert: {
          avatar_url?: string | null
          family_id?: string | null
          full_name?: string | null
          user_id?: string | null
        }
        Update: {
          avatar_url?: string | null
          family_id?: string | null
          full_name?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      accept_family_invite: { Args: { _code: string }; Returns: string }
      accept_family_request: {
        Args: { _connection_id: string }
        Returns: undefined
      }
      block_family_request: {
        Args: { _connection_id: string }
        Returns: undefined
      }
      can_manage_medicines: {
        Args: { _actor: string; _owner: string }
        Returns: boolean
      }
      can_send_reminder: {
        Args: { _recipient: string; _sender: string }
        Returns: boolean
      }
      check_rate_limit: {
        Args: {
          _function_name: string
          _max_calls: number
          _user_id: string
          _window_ms?: number
        }
        Returns: boolean
      }
      decline_family_request: {
        Args: { _connection_id: string }
        Returns: undefined
      }
      generate_family_id:
        | { Args: never; Returns: string }
        | { Args: { _name?: string }; Returns: string }
      get_public_reviews: {
        Args: { _limit?: number }
        Returns: {
          comment: string
          created_at: string
          display_name: string
          id: string
          rating: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_family_admin: {
        Args: { _group_id: string; _user_id: string }
        Returns: boolean
      }
      is_family_member: {
        Args: { _group_id: string; _user_id: string }
        Returns: boolean
      }
      lookup_family_invite: {
        Args: { _code: string }
        Returns: {
          expires_at: string
          group_id: string
          id: string
        }[]
      }
      mark_dose_skipped: {
        Args: { _dose_id: string; _reason?: string }
        Returns: undefined
      }
      mark_dose_taken: { Args: { _dose_id: string }; Returns: undefined }
      remove_family_connection: {
        Args: { _connection_id: string; _reason?: string }
        Returns: undefined
      }
      review_payment_request: {
        Args: { _approve: boolean; _notes?: string; _request_id: string }
        Returns: undefined
      }
      search_blood_donors: {
        Args: { _blood_group: string; _limit?: number; _pin_code: string }
        Returns: {
          age: number
          blood_group: string
          city: string
          gender: string
          id: string
          name: string
          phone: string
          pin_code: string
        }[]
      }
      send_manual_reminder: {
        Args: {
          _medicine_name: string
          _message: string
          _recipient: string
          _scheduled_for?: string
        }
        Returns: string
      }
      send_reminder_now: { Args: { _schedule_id: string }; Returns: string }
      set_connection_permission: {
        Args: { _connection_id: string; _enabled: boolean; _key: string }
        Returns: undefined
      }
      set_connection_relationship: {
        Args: { _connection_id: string; _relationship: string }
        Returns: undefined
      }
      snooze_dose: {
        Args: { _dose_id: string; _minutes?: number }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      family_role:
        | "admin"
        | "parent"
        | "child"
        | "caregiver"
        | "emergency"
        | "doctor"
        | "custom"
      notification_type: "info" | "success" | "warning" | "emergency"
      reminder_status: "pending" | "taken" | "missed" | "snoozed"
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
      app_role: ["admin", "moderator", "user"],
      family_role: [
        "admin",
        "parent",
        "child",
        "caregiver",
        "emergency",
        "doctor",
        "custom",
      ],
      notification_type: ["info", "success", "warning", "emergency"],
      reminder_status: ["pending", "taken", "missed", "snoozed"],
    },
  },
} as const
