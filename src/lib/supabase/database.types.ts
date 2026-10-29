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
          output: Json;
          owner_id: string;
          prompt_version: string;
          raw_output: string;
          task: Database["public"]["Enums"]["ai_task"];
        };
        Insert: {
          created_at?: string;
          id?: never;
          input_hash: string;
          model: string;
          output: Json;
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
          output?: Json;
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
      consents: {
        Row: {
          accepted_at: string;
          id: string;
          owner_id: string;
          version: string;
        };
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
          traits: Json;
          updated_at: string;
          weight_kg: number | null;
        };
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
          traits: Json;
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
          traits?: Json;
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
      reminders: {
        Row: {
          channels: Database["public"]["Enums"]["reminder_channel"][];
          created_at: string;
          due_at: string;
          health_record_id: string | null;
          id: string;
          kind: Database["public"]["Enums"]["reminder_kind"];
          owner_id: string;
          pet_id: string;
          sent_at: string | null;
          title: string;
          updated_at: string;
        };
        Insert: {
          channels?: Database["public"]["Enums"]["reminder_channel"][];
          created_at?: string;
          due_at: string;
          health_record_id?: string | null;
          id?: string;
          kind: Database["public"]["Enums"]["reminder_kind"];
          owner_id?: string;
          pet_id: string;
          sent_at?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          channels?: Database["public"]["Enums"]["reminder_channel"][];
          created_at?: string;
          due_at?: string;
          health_record_id?: string | null;
          id?: string;
          kind?: Database["public"]["Enums"]["reminder_kind"];
          owner_id?: string;
          pet_id?: string;
          sent_at?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reminders_owner_id_health_record_id_fkey";
            columns: ["owner_id", "health_record_id"];
            isOneToOne: false;
            referencedRelation: "health_records";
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
        | "recovery_recap";
      pet_sex: "male" | "female" | "unknown";
      record_kind: "vaccine" | "deworming" | "vet_visit";
      record_source: "manual" | "scan";
      reminder_channel: "email" | "push";
      reminder_kind:
        "vaccine" | "deworming" | "wellness_visit" | "check_in" | "medication";
      species: "dog" | "cat";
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
      ],
      pet_sex: ["male", "female", "unknown"],
      record_kind: ["vaccine", "deworming", "vet_visit"],
      record_source: ["manual", "scan"],
      reminder_channel: ["email", "push"],
      reminder_kind: [
        "vaccine",
        "deworming",
        "wellness_visit",
        "check_in",
        "medication",
      ],
      species: ["dog", "cat"],
    },
  },
} as const;
