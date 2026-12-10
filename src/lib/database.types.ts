// Generado desde el proyecto Supabase "Trainify" — no editar a mano.
// Regenerar: npx supabase gen types typescript --project-id wwshvkqknuaaoiutcdso > supabase/types/database.types.ts
// Uso en Expo: createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY)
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
      exercises: {
        Row: {
          category: string | null
          contraindications: string[]
          demands: string[]
          created_at: string
          description: string | null
          difficulty: string
          equipment: string | null
          external_id: string | null
          fit_goals: string[]
          id: string
          impact: string | null
          intensity: string | null
          media_url: string | null
          media_urls: string[]
          muscle_group: string
          name: string
          name_es: string | null
          owner_id: string | null
          secondary_muscles: string[]
          source: string
          stress_joints: string[]
          thumbnail_url: string | null
        }
        Insert: {
          category?: string | null
          contraindications?: string[]
          demands?: string[]
          created_at?: string
          description?: string | null
          difficulty?: string
          equipment?: string | null
          external_id?: string | null
          fit_goals?: string[]
          id?: string
          impact?: string | null
          intensity?: string | null
          media_url?: string | null
          media_urls?: string[]
          muscle_group: string
          name: string
          name_es?: string | null
          owner_id?: string | null
          secondary_muscles?: string[]
          source: string
          stress_joints?: string[]
          thumbnail_url?: string | null
        }
        Update: {
          category?: string | null
          contraindications?: string[]
          demands?: string[]
          created_at?: string
          description?: string | null
          difficulty?: string
          equipment?: string | null
          external_id?: string | null
          fit_goals?: string[]
          id?: string
          impact?: string | null
          intensity?: string | null
          media_url?: string | null
          media_urls?: string[]
          muscle_group?: string
          name?: string
          name_es?: string | null
          owner_id?: string | null
          secondary_muscles?: string[]
          source?: string
          stress_joints?: string[]
          thumbnail_url?: string | null
        }
        Relationships: []
      }
      playlist_items: {
        Row: {
          duration_sec: number | null
          exercise_id: string | null
          id: string
          kind: string
          notes: string | null
          playlist_id: string
          position: number
          reps: number | null
          rest_sec: number | null
          sets: number | null
          weight_kg: number | null
        }
        Insert: {
          duration_sec?: number | null
          exercise_id?: string | null
          id?: string
          kind: string
          notes?: string | null
          playlist_id: string
          position: number
          reps?: number | null
          rest_sec?: number | null
          sets?: number | null
          weight_kg?: number | null
        }
        Update: {
          duration_sec?: number | null
          exercise_id?: string | null
          id?: string
          kind?: string
          notes?: string | null
          playlist_id?: string
          position?: number
          reps?: number | null
          rest_sec?: number | null
          sets?: number | null
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "playlist_items_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlist_items_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
        ]
      }
      playlists: {
        Row: {
          cover_url: string | null
          created_at: string
          description: string | null
          goal: string | null
          id: string
          level: string | null
          name: string
          owner_id: string
          source_playlist_id: string | null
          updated_at: string
          visibility: string
        }
        Insert: {
          cover_url?: string | null
          created_at?: string
          description?: string | null
          goal?: string | null
          id?: string
          level?: string | null
          name: string
          owner_id?: string
          source_playlist_id?: string | null
          updated_at?: string
          visibility?: string
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          description?: string | null
          goal?: string | null
          id?: string
          level?: string | null
          name?: string
          owner_id?: string
          source_playlist_id?: string | null
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "playlists_source_playlist_id_fkey"
            columns: ["source_playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_playlists: {
        Row: {
          created_at: string
          playlist_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          playlist_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          playlist_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_playlists_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
        ]
      }
      scheduled_workouts: {
        Row: {
          created_at: string
          id: string
          playlist_id: string
          recurrence_weekdays: number[] | null
          scheduled_date: string
          until_date: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          playlist_id: string
          recurrence_weekdays?: number[] | null
          scheduled_date: string
          until_date?: string | null
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          playlist_id?: string
          recurrence_weekdays?: number[] | null
          scheduled_date?: string
          until_date?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_workouts_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
        ]
      }
      session_pauses: {
        Row: {
          duration_sec: number
          exercise_id: string | null
          id: string
          playlist_item_id: string | null
          reason: string
          session_id: string
          started_at: string
        }
        Insert: {
          duration_sec: number
          exercise_id?: string | null
          id?: string
          playlist_item_id?: string | null
          reason?: string
          session_id: string
          started_at?: string
        }
        Update: {
          duration_sec?: number
          exercise_id?: string | null
          id?: string
          playlist_item_id?: string | null
          reason?: string
          session_id?: string
          started_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_pauses_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_pauses_playlist_item_id_fkey"
            columns: ["playlist_item_id"]
            isOneToOne: false
            referencedRelation: "playlist_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_pauses_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "workout_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      session_set_logs: {
        Row: {
          completed_at: string
          duration_sec: number | null
          exercise_id: string | null
          id: string
          planned_reps: number | null
          planned_weight_kg: number | null
          playlist_item_id: string | null
          reps_done: number | null
          session_id: string
          set_number: number
          weight_kg: number | null
        }
        Insert: {
          completed_at?: string
          duration_sec?: number | null
          exercise_id?: string | null
          id?: string
          planned_reps?: number | null
          planned_weight_kg?: number | null
          playlist_item_id?: string | null
          reps_done?: number | null
          session_id: string
          set_number: number
          weight_kg?: number | null
        }
        Update: {
          completed_at?: string
          duration_sec?: number | null
          exercise_id?: string | null
          id?: string
          planned_reps?: number | null
          planned_weight_kg?: number | null
          playlist_item_id?: string | null
          reps_done?: number | null
          session_id?: string
          set_number?: number
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "session_set_logs_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_set_logs_playlist_item_id_fkey"
            columns: ["playlist_item_id"]
            isOneToOne: false
            referencedRelation: "playlist_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_set_logs_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "workout_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      user_profiles: {
        Row: {
          bio: string | null
          birth_year: number | null
          created_at: string
          display_name: string | null
          equipment: string[]
          goals: string[]
          health_conditions: string[]
          height_cm: number | null
          injuries: string[]
          level: string
          onboarding_completed_at: string | null
          photo_url: string | null
          session_minutes: number | null
          sex: string | null
          training_days_per_week: number | null
          updated_at: string
          user_id: string
          username: string
          weight_kg: number | null
        }
        Insert: {
          bio?: string | null
          birth_year?: number | null
          created_at?: string
          display_name?: string | null
          equipment?: string[]
          goals?: string[]
          health_conditions?: string[]
          height_cm?: number | null
          injuries?: string[]
          level?: string
          onboarding_completed_at?: string | null
          photo_url?: string | null
          session_minutes?: number | null
          sex?: string | null
          training_days_per_week?: number | null
          updated_at?: string
          user_id: string
          username: string
          weight_kg?: number | null
        }
        Update: {
          bio?: string | null
          birth_year?: number | null
          created_at?: string
          display_name?: string | null
          equipment?: string[]
          goals?: string[]
          health_conditions?: string[]
          height_cm?: number | null
          injuries?: string[]
          level?: string
          onboarding_completed_at?: string | null
          photo_url?: string | null
          session_minutes?: number | null
          sex?: string | null
          training_days_per_week?: number | null
          updated_at?: string
          user_id?: string
          username?: string
          weight_kg?: number | null
        }
        Relationships: []
      }
      workout_sessions: {
        Row: {
          ended_at: string | null
          feedback_note: string | null
          id: string
          playlist_id: string | null
          playlist_name: string
          rpe: number | null
          scheduled_workout_id: string | null
          started_at: string
          status: string
          total_duration_sec: number | null
          user_id: string
        }
        Insert: {
          ended_at?: string | null
          feedback_note?: string | null
          id?: string
          playlist_id?: string | null
          playlist_name: string
          rpe?: number | null
          scheduled_workout_id?: string | null
          started_at?: string
          status?: string
          total_duration_sec?: number | null
          user_id?: string
        }
        Update: {
          ended_at?: string | null
          feedback_note?: string | null
          id?: string
          playlist_id?: string | null
          playlist_name?: string
          rpe?: number | null
          scheduled_workout_id?: string | null
          started_at?: string
          status?: string
          total_duration_sec?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_sessions_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_sessions_scheduled_workout_id_fkey"
            columns: ["scheduled_workout_id"]
            isOneToOne: false
            referencedRelation: "scheduled_workouts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      playlist_summaries: {
        Row: {
          cover_thumb_url: string | null
          cover_url: string | null
          description: string | null
          est_minutes: number | null
          exercise_count: number | null
          goal: string | null
          id: string | null
          level: string | null
          muscle_groups: string[] | null
          name: string | null
          owner_id: string | null
          updated_at: string | null
          visibility: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      duplicate_playlist: {
        Args: { p_name?: string; p_source_id: string }
        Returns: string
      }
      exercise_filter_options: {
        Args: never
        Returns: {
          difficulties: string[]
          equipment: string[]
          muscle_groups: string[]
        }[]
      }
      finish_session: {
        Args: {
          p_ended_at?: string
          p_note?: string
          p_rpe?: number
          p_session_id: string
          p_status?: string
        }
        Returns: {
          ended_at: string | null
          feedback_note: string | null
          id: string
          playlist_id: string | null
          playlist_name: string
          rpe: number | null
          scheduled_workout_id: string | null
          started_at: string
          status: string
          total_duration_sec: number | null
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "workout_sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_adaptive_rest: {
        Args: { p_playlist_id: string }
        Returns: {
          exercise_id: string
          planned_rest_sec: number
          playlist_item_id: string
          samples: number
          suggested_rest_sec: number
        }[]
      }
      get_calendar: {
        Args: { p_from: string; p_to: string; p_tz?: string }
        Returns: {
          completed: boolean
          day: string
          kind: string
          playlist_id: string
          playlist_name: string
          scheduled_workout_id: string
          session_id: string
        }[]
      }
      get_my_routines: {
        Args: { p_limit?: number }
        Returns: {
          cover_url: string
          est_minutes: number
          exercise_count: number
          exercises_done: number
          muscle_groups: string[]
          name: string
          playlist_id: string
          remaining_minutes: number
          session_id: string
        }[]
      }
      get_playlist_stats: {
        Args: { p_playlist_id: string }
        Returns: {
          copies: number
          saved_by_me: boolean
          saves: number
        }[]
      }
      get_progress: { Args: { p_tz?: string }; Returns: Json }
      get_previous_sets: {
        Args: { p_exercise_id: string }
        Returns: {
          reps_done: number
          set_number: number
          weight_kg: number
        }[]
      }
      get_public_profiles: {
        Args: { p_ids: string[] }
        Returns: {
          display_name: string
          photo_url: string
          user_id: string
          username: string
        }[]
      }
      get_user_profile: {
        Args: { p_user_id: string }
        Returns: {
          bio: string
          display_name: string
          photo_url: string
          public_playlists: number
          saves_received: number
          user_id: string
          username: string
        }[]
      }
      search_playlists: {
        Args: { p_limit?: number; p_query?: string }
        Returns: {
          cover_thumb_url: string
          cover_url: string
          description: string
          est_minutes: number
          exercise_count: number
          goal: string
          id: string
          level: string
          muscle_groups: string[]
          name: string
          owner_id: string
          saves: number
        }[]
      }
      search_users: {
        Args: { p_limit?: number; p_query?: string }
        Returns: {
          bio: string
          display_name: string
          photo_url: string
          public_playlists: number
          user_id: string
          username: string
        }[]
      }
      get_session_summary: {
        Args: { p_session_id: string }
        Returns: {
          duration_sec: number
          records: Json
          total_sets: number
          volume_kg: number
        }[]
      }
      get_streak: { Args: { p_tz?: string }; Returns: number }
      is_username_available: { Args: { p_username: string }; Returns: boolean }
      recommend_exercises: {
        Args: { p_limit?: number }
        Returns: {
          difficulty: string
          equipment: string
          exercise_id: string
          media_url: string
          muscle_group: string
          name: string
          reason: string
          score: number
          thumbnail_url: string
        }[]
      }
      recommend_playlists: {
        Args: { p_limit?: number }
        Returns: {
          cover_thumb_url: string
          cover_url: string
          est_minutes: number
          exercise_count: number
          goal: string
          id: string
          level: string
          muscle_groups: string[]
          name: string
          owner_id: string
          reason_kind: string
          reason_ref: string
          score: number
        }[]
      }
      reorder_playlist_items: {
        Args: { p_item_ids: string[]; p_playlist_id: string }
        Returns: undefined
      }
      save_playlist: {
        Args: { p_items: Json; p_playlist: Json }
        Returns: string
      }
      search_exercises: {
        Args: {
          p_difficulty?: string
          p_equipment?: string
          p_limit?: number
          p_muscle?: string
          p_offset?: number
          p_only_custom?: boolean
          p_lang?: string
          p_query?: string
        }
        Returns: {
          category: string | null
          created_at: string
          description: string | null
          difficulty: string
          equipment: string | null
          external_id: string | null
          id: string
          media_url: string | null
          media_urls: string[]
          muscle_group: string
          name: string
          name_es: string | null
          owner_id: string | null
          secondary_muscles: string[]
          source: string
          thumbnail_url: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "exercises"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      start_session: {
        Args: {
          p_playlist_id: string
          p_scheduled_workout_id?: string
          p_session_id?: string
          p_started_at?: string
        }
        Returns: string
      }
      suggest_load: {
        Args: { p_exercise_id: string }
        Returns: {
          action: string
          last_reps: number
          last_weight_kg: number
          reason: string
          reason_code: string
          sessions_considered: number
          suggested_reps: number
          suggested_weight_kg: number
        }[]
      }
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
    Enums: {},
  },
} as const
