export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  public: {
    Tables: {
      ai_cache: {
        Row: {
          created_at: string;
          id: number;
          input_hash: string;
          model: string;
          output: NonNullable<Json>;
          owner_id: string;
          prompt_version: string;
          raw_output: string;
          task: Database["public"]["Enums"]["ai_task"];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: never;
          input_hash: string;
          model: string;
          output: NonNullable<Json>;
          owner_id: string;
          prompt_version: string;
          raw_output: string;
          task: Database["public"]["Enums"]["ai_task"];
        };
        Update: {
          created_at?: string;
          id?: never;
          input_hash?: string;
          model?: string;
          output?: NonNullable<Json>;
          owner_id?: string;
          prompt_version?: string;
          raw_output?: string;
          task?: Database["public"]["Enums"]["ai_task"];
        };
        Relationships: [];
      };
      ai_calls: {
        Row: {
          created_at: string;
          duration_ms: number;
          id: number;
          model: string;
          outcome: Database["public"]["Enums"]["ai_call_outcome"];
          owner_id: string | null;
          raw_output: string | null;
          task: Database["public"]["Enums"]["ai_task"];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          duration_ms: number;
          id?: never;
          model: string;
          outcome: Database["public"]["Enums"]["ai_call_outcome"];
          owner_id?: string | null;
          raw_output?: string | null;
          task: Database["public"]["Enums"]["ai_task"];
        };
        Update: {
          created_at?: string;
          duration_ms?: number;
          id?: never;
          model?: string;
          outcome?: Database["public"]["Enums"]["ai_call_outcome"];
          owner_id?: string | null;
          raw_output?: string | null;
          task?: Database["public"]["Enums"]["ai_task"];
        };
        Relationships: [];
      };
      breed_risks: {
        Row: {
          active: boolean;
          aliases: string[];
          breed: string;
          created_at: string;
          id: string;
          note: string;
          reviewed_by: string | null;
          reviewed_on: string | null;
          risk: string;
          sort_order: number;
          species: Database["public"]["Enums"]["species"];
          updated_at: string;
          vet_reviewed: boolean;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          aliases?: string[];
          breed: string;
          created_at?: string;
          id?: string;
          note: string;
          reviewed_by?: string | null;
          reviewed_on?: string | null;
          risk: string;
          sort_order?: number;
          species: Database["public"]["Enums"]["species"];
          updated_at?: string;
          vet_reviewed?: boolean;
        };
        Update: {
          active?: boolean;
          aliases?: string[];
          breed?: string;
          created_at?: string;
          id?: string;
          note?: string;
          reviewed_by?: string | null;
          reviewed_on?: string | null;
          risk?: string;
          sort_order?: number;
          species?: Database["public"]["Enums"]["species"];
          updated_at?: string;
          vet_reviewed?: boolean;
        };
        Relationships: [];
      };
      check_in_media: {
        Row: {
          check_in_id: string;
          created_at: string;
          duration_seconds: number | null;
          id: string;
          kind: Database["public"]["Enums"]["media_kind"];
          owner_id: string;
          path: string;
        };
        ComputedFields: never;
        Insert: {
          check_in_id: string;
          created_at?: string;
          duration_seconds?: number | null;
          id?: string;
          kind: Database["public"]["Enums"]["media_kind"];
          owner_id?: string;
          path: string;
        };
        Update: {
          check_in_id?: string;
          created_at?: string;
          duration_seconds?: number | null;
          id?: string;
          kind?: Database["public"]["Enums"]["media_kind"];
          owner_id?: string;
          path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "check_in_media_owner_id_check_in_id_fkey";
            columns: ["owner_id", "check_in_id"];
            isOneToOne: false;
            referencedRelation: "check_ins";
            referencedColumns: ["owner_id", "id"];
          },
        ];
      };
      check_ins: {
        Row: {
          answers: Json | null;
          completed_at: string | null;
          created_at: string;
          due_at: string;
          finalized_at: string | null;
          id: string;
          notes: string | null;
          owner_id: string;
          plan_id: string;
          result: Json | null;
          updated_at: string;
          urgency: Database["public"]["Enums"]["urgency"] | null;
        };
        ComputedFields: never;
        Insert: {
          answers?: Json | null;
          completed_at?: string | null;
          created_at?: string;
          due_at: string;
          finalized_at?: string | null;
          id?: string;
          notes?: string | null;
          owner_id?: string;
          plan_id: string;
          result?: Json | null;
          updated_at?: string;
          urgency?: Database["public"]["Enums"]["urgency"] | null;
        };
        Update: {
          answers?: Json | null;
          completed_at?: string | null;
          created_at?: string;
          due_at?: string;
          finalized_at?: string | null;
          id?: string;
          notes?: string | null;
          owner_id?: string;
          plan_id?: string;
          result?: Json | null;
          updated_at?: string;
          urgency?: Database["public"]["Enums"]["urgency"] | null;
        };
        Relationships: [
          {
            foreignKeyName: "check_ins_owner_id_plan_id_fkey";
            columns: ["owner_id", "plan_id"];
            isOneToOne: false;
            referencedRelation: "recovery_plans";
            referencedColumns: ["owner_id", "id"];
          },
        ];
      };
      check_media: {
        Row: {
          check_id: string;
          created_at: string;
          duration_seconds: number | null;
          id: string;
          kind: Database["public"]["Enums"]["media_kind"];
          owner_id: string;
          path: string;
        };
        ComputedFields: never;
        Insert: {
          check_id: string;
          created_at?: string;
          duration_seconds?: number | null;
          id?: string;
          kind: Database["public"]["Enums"]["media_kind"];
          owner_id?: string;
          path: string;
        };
        Update: {
          check_id?: string;
          created_at?: string;
          duration_seconds?: number | null;
          id?: string;
          kind?: Database["public"]["Enums"]["media_kind"];
          owner_id?: string;
          path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "check_media_owner_id_check_id_fkey";
            columns: ["owner_id", "check_id"];
            isOneToOne: false;
            referencedRelation: "symptom_checks";
            referencedColumns: ["owner_id", "id"];
          },
        ];
      };
      consents: {
        Row: {
          accepted_at: string;
          id: string;
          owner_id: string;
          version: string;
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string;
          id?: string;
          owner_id?: string;
          version: string;
        };
        Update: {
          accepted_at?: string;
          id?: string;
          owner_id?: string;
          version?: string;
        };
        Relationships: [];
      };
      dose_logs: {
        Row: {
          created_at: string;
          given_at: string;
          id: string;
          medication_id: string;
          owner_id: string;
          scheduled_for: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          given_at?: string;
          id?: string;
          medication_id: string;
          owner_id?: string;
          scheduled_for: string;
        };
        Update: {
          created_at?: string;
          given_at?: string;
          id?: string;
          medication_id?: string;
          owner_id?: string;
          scheduled_for?: string;
        };
        Relationships: [
          {
            foreignKeyName: "dose_logs_owner_id_medication_id_fkey";
            columns: ["owner_id", "medication_id"];
            isOneToOne: false;
            referencedRelation: "medications";
            referencedColumns: ["owner_id", "id"];
          },
        ];
      };
      health_records: {
        Row: {
          created_at: string;
          given_on: string;
          id: string;
          kind: Database["public"]["Enums"]["record_kind"];
          name: string;
          next_due_on: string | null;
          owner_id: string;
          pet_id: string;
          source: Database["public"]["Enums"]["record_source"];
          source_image_path: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          given_on: string;
          id?: string;
          kind: Database["public"]["Enums"]["record_kind"];
          name: string;
          next_due_on?: string | null;
          owner_id?: string;
          pet_id: string;
          source?: Database["public"]["Enums"]["record_source"];
          source_image_path?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          given_on?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["record_kind"];
          name?: string;
          next_due_on?: string | null;
          owner_id?: string;
          pet_id?: string;
          source?: Database["public"]["Enums"]["record_source"];
          source_image_path?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "health_records_owner_id_pet_id_fkey";
            columns: ["owner_id", "pet_id"];
            isOneToOne: false;
            referencedRelation: "pets";
            referencedColumns: ["owner_id", "id"];
          },
        ];
      };
      measurement_rules: {
        Row: {
          above: number;
          active: boolean;
          code: string;
          context: Database["public"]["Enums"]["breath_context"] | null;
          created_at: string;
          id: string;
          kind: Database["public"]["Enums"]["measurement_kind"];
          message: string;
          min_age_months: number;
          reviewed_by: string | null;
          reviewed_on: string | null;
          sort_order: number;
          source: string;
          species: Database["public"]["Enums"]["species"] | null;
          updated_at: string;
          urgency: Database["public"]["Enums"]["urgency"];
          vet_reviewed: boolean;
        };
        ComputedFields: never;
        Insert: {
          above: number;
          active?: boolean;
          code: string;
          context?: Database["public"]["Enums"]["breath_context"] | null;
          created_at?: string;
          id?: string;
          kind: Database["public"]["Enums"]["measurement_kind"];
          message: string;
          min_age_months?: number;
          reviewed_by?: string | null;
          reviewed_on?: string | null;
          sort_order?: number;
          source: string;
          species?: Database["public"]["Enums"]["species"] | null;
          updated_at?: string;
          urgency?: Database["public"]["Enums"]["urgency"];
          vet_reviewed?: boolean;
        };
        Update: {
          above?: number;
          active?: boolean;
          code?: string;
          context?: Database["public"]["Enums"]["breath_context"] | null;
          created_at?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["measurement_kind"];
          message?: string;
          min_age_months?: number;
          reviewed_by?: string | null;
          reviewed_on?: string | null;
          sort_order?: number;
          source?: string;
          species?: Database["public"]["Enums"]["species"] | null;
          updated_at?: string;
          urgency?: Database["public"]["Enums"]["urgency"];
          vet_reviewed?: boolean;
        };
        Relationships: [];
      };
      medications: {
        Row: {
          created_at: string;
          dose_times: string[];
          end_on: string | null;
          id: string;
          instructions: string;
          name: string;
          owner_id: string;
          plan_id: string;
          start_on: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          dose_times: string[];
          end_on?: string | null;
          id?: string;
          instructions: string;
          name: string;
          owner_id?: string;
          plan_id: string;
          start_on: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          dose_times?: string[];
          end_on?: string | null;
          id?: string;
          instructions?: string;
          name?: string;
          owner_id?: string;
          plan_id?: string;
          start_on?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "medications_owner_id_plan_id_fkey";
            columns: ["owner_id", "plan_id"];
            isOneToOne: false;
            referencedRelation: "recovery_plans";
            referencedColumns: ["owner_id", "id"];
          },
        ];
      };
      pet_measurements: {
        Row: {
          context: Database["public"]["Enums"]["breath_context"] | null;
          created_at: string;
          id: string;
          kind: Database["public"]["Enums"]["measurement_kind"];
          measured_at: string;
          measured_on: string;
          method: Database["public"]["Enums"]["measurement_method"];
          owner_id: string;
          pet_id: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          context?: Database["public"]["Enums"]["breath_context"] | null;
          created_at?: string;
          id?: string;
          kind: Database["public"]["Enums"]["measurement_kind"];
          measured_at?: string;
          measured_on?: string;
          method: Database["public"]["Enums"]["measurement_method"];
          owner_id?: string;
          pet_id: string;
          value: number;
        };
        Update: {
          context?: Database["public"]["Enums"]["breath_context"] | null;
          created_at?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["measurement_kind"];
          measured_at?: string;
          measured_on?: string;
          method?: Database["public"]["Enums"]["measurement_method"];
          owner_id?: string;
          pet_id?: string;
          value?: number;
        };
        Relationships: [
          {
            foreignKeyName: "pet_measurements_owner_id_pet_id_fkey";
            columns: ["owner_id", "pet_id"];
            isOneToOne: false;
            referencedRelation: "pets";
            referencedColumns: ["owner_id", "id"];
          },
        ];
      };
      pet_questions: {
        Row: {
          answer: NonNullable<Json>;
          check_id: string | null;
          created_at: string;
          for_vet: boolean;
          id: string;
          kind: Database["public"]["Enums"]["answer_kind"];
          owner_id: string;
          pet_id: string;
          plan_id: string | null;
          question: string;
          raw_output: string | null;
        };
        ComputedFields: never;
        Insert: {
          answer: NonNullable<Json>;
          check_id?: string | null;
          created_at?: string;
          for_vet?: boolean;
          id?: string;
          kind: Database["public"]["Enums"]["answer_kind"];
          owner_id: string;
          pet_id: string;
          plan_id?: string | null;
          question: string;
          raw_output?: string | null;
        };
        Update: {
          answer?: NonNullable<Json>;
          check_id?: string | null;
          created_at?: string;
          for_vet?: boolean;
          id?: string;
          kind?: Database["public"]["Enums"]["answer_kind"];
          owner_id?: string;
          pet_id?: string;
          plan_id?: string | null;
          question?: string;
          raw_output?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "pet_questions_owner_id_check_id_fkey";
            columns: ["owner_id", "check_id"];
            isOneToOne: false;
            referencedRelation: "symptom_checks";
            referencedColumns: ["owner_id", "id"];
          },
          {
            foreignKeyName: "pet_questions_owner_id_pet_id_fkey";
            columns: ["owner_id", "pet_id"];
            isOneToOne: false;
            referencedRelation: "pets";
            referencedColumns: ["owner_id", "id"];
          },
          {
            foreignKeyName: "pet_questions_owner_id_plan_id_fkey";
            columns: ["owner_id", "plan_id"];
            isOneToOne: false;
            referencedRelation: "recovery_plans";
            referencedColumns: ["owner_id", "id"];
          },
        ];
      };
      pets: {
        Row: {
          birth_date: string;
          breed: string;
          created_at: string;
          id: string;
          is_mixed_breed: boolean;
          name: string;
          owner_id: string;
          photo_path: string | null;
          sex: Database["public"]["Enums"]["pet_sex"];
          species: Database["public"]["Enums"]["species"];
          traits: NonNullable<Json>;
          updated_at: string;
          weight_kg: number | null;
        };
        ComputedFields: never;
        Insert: {
          birth_date: string;
          breed: string;
          created_at?: string;
          id?: string;
          is_mixed_breed: boolean;
          name: string;
          owner_id?: string;
          photo_path?: string | null;
          sex?: Database["public"]["Enums"]["pet_sex"];
          species: Database["public"]["Enums"]["species"];
          traits: NonNullable<Json>;
          updated_at?: string;
          weight_kg?: number | null;
        };
        Update: {
          birth_date?: string;
          breed?: string;
          created_at?: string;
          id?: string;
          is_mixed_breed?: boolean;
          name?: string;
          owner_id?: string;
          photo_path?: string | null;
          sex?: Database["public"]["Enums"]["pet_sex"];
          species?: Database["public"]["Enums"]["species"];
          traits?: NonNullable<Json>;
          updated_at?: string;
          weight_kg?: number | null;
        };
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          auth: string;
          created_at: string;
          endpoint: string;
          id: string;
          owner_id: string;
          p256dh: string;
        };
        ComputedFields: never;
        Insert: {
          auth: string;
          created_at?: string;
          endpoint: string;
          id?: string;
          owner_id?: string;
          p256dh: string;
        };
        Update: {
          auth?: string;
          created_at?: string;
          endpoint?: string;
          id?: string;
          owner_id?: string;
          p256dh?: string;
        };
        Relationships: [];
      };
      recovery_plans: {
        Row: {
          body_region: Database["public"]["Enums"]["body_region"] | null;
          created_at: string;
          ended_on: string | null;
          id: string;
          owner_id: string;
          pet_id: string;
          recap: Json | null;
          source_check_id: string | null;
          started_on: string;
          status: Database["public"]["Enums"]["recovery_status"];
          title: string;
          updated_at: string;
          urgency: Database["public"]["Enums"]["urgency"];
          watch_for: string[];
        };
        ComputedFields: never;
        Insert: {
          body_region?: Database["public"]["Enums"]["body_region"] | null;
          created_at?: string;
          ended_on?: string | null;
          id?: string;
          owner_id?: string;
          pet_id: string;
          recap?: Json | null;
          source_check_id?: string | null;
          started_on?: string;
          status?: Database["public"]["Enums"]["recovery_status"];
          title: string;
          updated_at?: string;
          urgency: Database["public"]["Enums"]["urgency"];
          watch_for: string[];
        };
        Update: {
          body_region?: Database["public"]["Enums"]["body_region"] | null;
          created_at?: string;
          ended_on?: string | null;
          id?: string;
          owner_id?: string;
          pet_id?: string;
          recap?: Json | null;
          source_check_id?: string | null;
          started_on?: string;
          status?: Database["public"]["Enums"]["recovery_status"];
          title?: string;
          updated_at?: string;
          urgency?: Database["public"]["Enums"]["urgency"];
          watch_for?: string[];
        };
        Relationships: [
          {
            foreignKeyName: "recovery_plans_owner_id_pet_id_fkey";
            columns: ["owner_id", "pet_id"];
            isOneToOne: false;
            referencedRelation: "pets";
            referencedColumns: ["owner_id", "id"];
          },
          {
            foreignKeyName: "recovery_plans_owner_id_source_check_id_fkey";
            columns: ["owner_id", "source_check_id"];
            isOneToOne: false;
            referencedRelation: "symptom_checks";
            referencedColumns: ["owner_id", "id"];
          },
        ];
      };
      red_flag_rules: {
        Row: {
          active: boolean;
          code: string;
          created_at: string;
          id: string;
          keywords: string[];
          message: string;
          question: string | null;
          reviewed_by: string | null;
          reviewed_on: string | null;
          sort_order: number;
          species: Database["public"]["Enums"]["species"] | null;
          updated_at: string;
          vet_reviewed: boolean;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          code: string;
          created_at?: string;
          id?: string;
          keywords?: string[];
          message: string;
          question?: string | null;
          reviewed_by?: string | null;
          reviewed_on?: string | null;
          sort_order?: number;
          species?: Database["public"]["Enums"]["species"] | null;
          updated_at?: string;
          vet_reviewed?: boolean;
        };
        Update: {
          active?: boolean;
          code?: string;
          created_at?: string;
          id?: string;
          keywords?: string[];
          message?: string;
          question?: string | null;
          reviewed_by?: string | null;
          reviewed_on?: string | null;
          sort_order?: number;
          species?: Database["public"]["Enums"]["species"] | null;
          updated_at?: string;
          vet_reviewed?: boolean;
        };
        Relationships: [];
      };
      reminders: {
        Row: {
          channels: Database["public"]["Enums"]["reminder_channel"][];
          check_in_id: string | null;
          created_at: string;
          due_at: string;
          health_record_id: string | null;
          id: string;
          kind: Database["public"]["Enums"]["reminder_kind"];
          medication_id: string | null;
          owner_id: string;
          pet_id: string;
          sent_at: string | null;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          channels?: Database["public"]["Enums"]["reminder_channel"][];
          check_in_id?: string | null;
          created_at?: string;
          due_at: string;
          health_record_id?: string | null;
          id?: string;
          kind: Database["public"]["Enums"]["reminder_kind"];
          medication_id?: string | null;
          owner_id?: string;
          pet_id: string;
          sent_at?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          channels?: Database["public"]["Enums"]["reminder_channel"][];
          check_in_id?: string | null;
          created_at?: string;
          due_at?: string;
          health_record_id?: string | null;
          id?: string;
          kind?: Database["public"]["Enums"]["reminder_kind"];
          medication_id?: string | null;
          owner_id?: string;
          pet_id?: string;
          sent_at?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reminders_owner_id_check_in_id_fkey";
            columns: ["owner_id", "check_in_id"];
            isOneToOne: false;
            referencedRelation: "check_ins";
            referencedColumns: ["owner_id", "id"];
          },
          {
            foreignKeyName: "reminders_owner_id_health_record_id_fkey";
            columns: ["owner_id", "health_record_id"];
            isOneToOne: false;
            referencedRelation: "health_records";
            referencedColumns: ["owner_id", "id"];
          },
          {
            foreignKeyName: "reminders_owner_id_medication_id_fkey";
            columns: ["owner_id", "medication_id"];
            isOneToOne: false;
            referencedRelation: "medications";
            referencedColumns: ["owner_id", "id"];
          },
          {
            foreignKeyName: "reminders_owner_id_pet_id_fkey";
            columns: ["owner_id", "pet_id"];
            isOneToOne: false;
            referencedRelation: "pets";
            referencedColumns: ["owner_id", "id"];
          },
        ];
      };
      summary_links: {
        Row: {
          content: NonNullable<Json>;
          created_at: string;
          expires_at: string;
          id: string;
          owner_id: string;
          pet_id: string;
          revoked_at: string | null;
          token_hash: string;
        };
        ComputedFields: never;
        Insert: {
          content: NonNullable<Json>;
          created_at?: string;
          expires_at: string;
          id?: string;
          owner_id: string;
          pet_id: string;
          revoked_at?: string | null;
          token_hash: string;
        };
        Update: {
          content?: NonNullable<Json>;
          created_at?: string;
          expires_at?: string;
          id?: string;
          owner_id?: string;
          pet_id?: string;
          revoked_at?: string | null;
          token_hash?: string;
        };
        Relationships: [
          {
            foreignKeyName: "summary_links_owner_id_pet_id_fkey";
            columns: ["owner_id", "pet_id"];
            isOneToOne: false;
            referencedRelation: "pets";
            referencedColumns: ["owner_id", "id"];
          },
        ];
      };
      symptom_checks: {
        Row: {
          answers: NonNullable<Json>;
          body_region: Database["public"]["Enums"]["body_region"] | null;
          created_at: string;
          description: string;
          finalized_at: string | null;
          id: string;
          owner_id: string;
          person_bitten: boolean;
          pet_id: string;
          result: Json | null;
          status: Database["public"]["Enums"]["check_status"];
          updated_at: string;
          urgency: Database["public"]["Enums"]["urgency"] | null;
        };
        ComputedFields: never;
        Insert: {
          answers?: NonNullable<Json>;
          body_region?: Database["public"]["Enums"]["body_region"] | null;
          created_at?: string;
          description?: string;
          finalized_at?: string | null;
          id?: string;
          owner_id?: string;
          person_bitten: boolean;
          pet_id: string;
          result?: Json | null;
          status?: Database["public"]["Enums"]["check_status"];
          updated_at?: string;
          urgency?: Database["public"]["Enums"]["urgency"] | null;
        };
        Update: {
          answers?: NonNullable<Json>;
          body_region?: Database["public"]["Enums"]["body_region"] | null;
          created_at?: string;
          description?: string;
          finalized_at?: string | null;
          id?: string;
          owner_id?: string;
          person_bitten?: boolean;
          pet_id?: string;
          result?: Json | null;
          status?: Database["public"]["Enums"]["check_status"];
          updated_at?: string;
          urgency?: Database["public"]["Enums"]["urgency"] | null;
        };
        Relationships: [
          {
            foreignKeyName: "symptom_checks_owner_id_pet_id_fkey";
            columns: ["owner_id", "pet_id"];
            isOneToOne: false;
            referencedRelation: "pets";
            referencedColumns: ["owner_id", "id"];
          },
        ];
      };
      vet_summaries: {
        Row: {
          created_at: string;
          edited_at: string | null;
          id: string;
          model: string | null;
          owner_id: string;
          pet_id: string;
          prompt_version: string | null;
          updated_at: string;
          written: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          edited_at?: string | null;
          id?: string;
          model?: string | null;
          owner_id?: string;
          pet_id: string;
          prompt_version?: string | null;
          updated_at?: string;
          written: NonNullable<Json>;
        };
        Update: {
          created_at?: string;
          edited_at?: string | null;
          id?: string;
          model?: string | null;
          owner_id?: string;
          pet_id?: string;
          prompt_version?: string | null;
          updated_at?: string;
          written?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "vet_summaries_owner_id_pet_id_fkey";
            columns: ["owner_id", "pet_id"];
            isOneToOne: false;
            referencedRelation: "pets";
            referencedColumns: ["owner_id", "id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      ai_call_outcome: "ok" | "busy" | "timeout" | "invalid_output" | "error";
      ai_task:
        | "traits"
        | "record_scan"
        | "triage"
        | "followup"
        | "vet_summary"
        | "recovery_recap"
        | "ask";
      answer_kind: "answer" | "medicine" | "emergency";
      body_region:
        | "head"
        | "eyes"
        | "ears"
        | "mouth"
        | "chest"
        | "belly"
        | "back"
        | "front_left_leg"
        | "front_right_leg"
        | "back_left_leg"
        | "back_right_leg"
        | "tail";
      breath_context: "asleep" | "resting" | "awake";
      check_status: "analyzing" | "done" | "failed";
      measurement_kind: "energy_level" | "appetite_level" | "breaths_per_min";
      measurement_method: "daily_check" | "tap";
      media_kind: "video" | "photo" | "voice_note";
      pet_sex: "male" | "female" | "unknown";
      record_kind: "vaccine" | "deworming" | "vet_visit";
      record_source: "manual" | "scan";
      recovery_status: "active" | "recovered" | "stopped";
      reminder_channel: "email" | "push";
      reminder_kind:
        "vaccine" | "deworming" | "wellness_visit" | "check_in" | "medication";
      species: "dog" | "cat";
      urgency: "go_now" | "see_vet_soon" | "monitor";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      ai_call_outcome: ["ok", "busy", "timeout", "invalid_output", "error"],
      ai_task: [
        "traits",
        "record_scan",
        "triage",
        "followup",
        "vet_summary",
        "recovery_recap",
        "ask",
      ],
      answer_kind: ["answer", "medicine", "emergency"],
      body_region: [
        "head",
        "eyes",
        "ears",
        "mouth",
        "chest",
        "belly",
        "back",
        "front_left_leg",
        "front_right_leg",
        "back_left_leg",
        "back_right_leg",
        "tail",
      ],
      breath_context: ["asleep", "resting", "awake"],
      check_status: ["analyzing", "done", "failed"],
      measurement_kind: ["energy_level", "appetite_level", "breaths_per_min"],
      measurement_method: ["daily_check", "tap"],
      media_kind: ["video", "photo", "voice_note"],
      pet_sex: ["male", "female", "unknown"],
      record_kind: ["vaccine", "deworming", "vet_visit"],
      record_source: ["manual", "scan"],
      recovery_status: ["active", "recovered", "stopped"],
      reminder_channel: ["email", "push"],
      reminder_kind: [
        "vaccine",
        "deworming",
        "wellness_visit",
        "check_in",
        "medication",
      ],
      species: ["dog", "cat"],
      urgency: ["go_now", "see_vet_soon", "monitor"],
    },
  },
} as const;
