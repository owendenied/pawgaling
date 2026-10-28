export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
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
      reminders: {
        Row: {
          channels: Database["public"]["Enums"]["reminder_channel"][];
          created_at: string;
          due_at: string;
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

type PublicSchema = Database["public"];

export type Tables<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Update"];
export type Enums<T extends keyof PublicSchema["Enums"]> =
  PublicSchema["Enums"][T];
