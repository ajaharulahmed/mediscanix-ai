import { supabase } from "@/integrations/supabase/client";

export interface FamilyConnectionRow {
  id: string;
  admin_id: string;
  member_id: string;
  status: "pending" | "accepted" | "rejected" | "declined" | "blocked" | "removed";
  relationship: string | null;
  permissions: Record<string, boolean>;
  created_at: string;
  updated_at: string;
}

export interface MedicineScheduleRow {
  id: string;
  owner_id: string;
  created_by: string;
  medicine_name: string;
  medicine_type: string | null;
  purpose: string | null;
  strength: string | null;
  dosage: string | null;
  quantity: number | null;
  morning: boolean | null;
  afternoon: boolean | null;
  evening: boolean | null;
  night: boolean | null;
  exact_times: string[] | null;
  food_relation: string | null;
  duration_days: number | null;
  start_date: string;
  end_date: string | null;
  repeat_schedule: string | null;
  reminder_frequency_min: number | null;
  instructions: string | null;
  notes: string | null;
  doctor_name: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export const familyService = {
  async getConnections(userId: string): Promise<{ data: FamilyConnectionRow[]; error: string | null }> {
    try {
      const [{ data: out, error: errOut }, { data: inc, error: errInc }] = await Promise.all([
        (supabase.from("family_connections" as never) as any)
          .select("*")
          .eq("admin_id", userId),
        (supabase.from("family_connections" as never) as any)
          .select("*")
          .eq("member_id", userId),
      ]);

      if (errOut || errInc) {
        return { data: [], error: errOut?.message || errInc?.message || "Failed to fetch connections" };
      }

      const all = [...((out as FamilyConnectionRow[]) ?? []), ...((inc as FamilyConnectionRow[]) ?? [])];
      return { data: all, error: null };
    } catch (err: any) {
      return { data: [], error: err?.message || "Unexpected error fetching connections" };
    }
  },

  async acceptRequest(connectionId: string): Promise<{ success: boolean; error: string | null }> {
    try {
      const { error } = await (supabase.rpc as any)("accept_family_request", { _connection_id: connectionId });
      if (error) return { success: false, error: error.message };
      return { success: true, error: null };
    } catch (err: any) {
      return { success: false, error: err?.message || "Failed to accept request" };
    }
  },

  async declineRequest(connectionId: string): Promise<{ success: boolean; error: string | null }> {
    try {
      const { error } = await (supabase.rpc as any)("decline_family_request", { _connection_id: connectionId });
      if (error) return { success: false, error: error.message };
      return { success: true, error: null };
    } catch (err: any) {
      return { success: false, error: err?.message || "Failed to decline request" };
    }
  },

  async blockRequest(connectionId: string): Promise<{ success: boolean; error: string | null }> {
    try {
      const { error } = await (supabase.rpc as any)("block_family_request", { _connection_id: connectionId });
      if (error) return { success: false, error: error.message };
      return { success: true, error: null };
    } catch (err: any) {
      return { success: false, error: err?.message || "Failed to block request" };
    }
  },

  async setPermission(connectionId: string, key: string, enabled: boolean): Promise<{ success: boolean; error: string | null }> {
    try {
      const { error } = await (supabase.rpc as any)("set_connection_permission", {
        _connection_id: connectionId,
        _key: key,
        _enabled: enabled,
      });
      if (error) return { success: false, error: error.message };
      return { success: true, error: null };
    } catch (err: any) {
      return { success: false, error: err?.message || "Failed to update permission" };
    }
  },

  async getMedicineSchedules(ownerId: string): Promise<{ data: MedicineScheduleRow[]; error: string | null }> {
    try {
      const { data, error } = await (supabase.from("medicine_schedules" as never) as any)
        .select("*")
        .eq("owner_id", ownerId)
        .order("created_at", { ascending: false });

      if (error) return { data: [], error: error.message };
      return { data: (data as MedicineScheduleRow[]) ?? [], error: null };
    } catch (err: any) {
      return { data: [], error: err?.message || "Failed to fetch medicine schedules" };
    }
  },

  async createMedicineSchedule(payload: Omit<MedicineScheduleRow, "id" | "created_at" | "updated_at">): Promise<{ data: MedicineScheduleRow | null; error: string | null }> {
    try {
      const { data, error } = await (supabase.from("medicine_schedules" as never) as any)
        .insert([payload])
        .select()
        .single();

      if (error) return { data: null, error: error.message };
      return { data: data as MedicineScheduleRow, error: null };
    } catch (err: any) {
      return { data: null, error: err?.message || "Failed to create medicine schedule" };
    }
  },

  async markDoseTaken(doseId: string): Promise<{ success: boolean; error: string | null }> {
    try {
      const { error } = await (supabase.rpc as any)("mark_dose_taken", { _dose_id: doseId });
      if (error) return { success: false, error: error.message };
      return { success: true, error: null };
    } catch (err: any) {
      return { success: false, error: err?.message || "Failed to mark dose as taken" };
    }
  },

  async markDoseSkipped(doseId: string, reason?: string): Promise<{ success: boolean; error: string | null }> {
    try {
      const { error } = await (supabase.rpc as any)("mark_dose_skipped", { _dose_id: doseId, _reason: reason || null });
      if (error) return { success: false, error: error.message };
      return { success: true, error: null };
    } catch (err: any) {
      return { success: false, error: err?.message || "Failed to mark dose as skipped" };
    }
  },

  async sendManualReminder(recipientId: string, medicineName: string, message: string): Promise<{ success: boolean; error: string | null }> {
    try {
      const { error } = await (supabase.rpc as any)("send_manual_reminder", {
        _recipient: recipientId,
        _medicine_name: medicineName || null,
        _message: message,
        _scheduled_for: null,
      });
      if (error) return { success: false, error: error.message };
      return { success: true, error: null };
    } catch (err: any) {
      return { success: false, error: err?.message || "Failed to send manual reminder" };
    }
  },
};
