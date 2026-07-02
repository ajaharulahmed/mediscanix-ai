-- Health Vault documents
CREATE TABLE public.vault_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  group_id uuid REFERENCES public.family_groups(id) ON DELETE SET NULL,
  title text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  storage_path text NOT NULL,
  mime_type text,
  size_bytes bigint,
  shared_with_family boolean NOT NULL DEFAULT false,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vault_documents TO authenticated;
GRANT ALL ON public.vault_documents TO service_role;
ALTER TABLE public.vault_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own vault docs" ON public.vault_documents
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Family members can view shared vault docs" ON public.vault_documents
  FOR SELECT USING (
    shared_with_family = true
    AND group_id IS NOT NULL
    AND public.is_family_member(group_id, auth.uid())
  );

CREATE TRIGGER update_vault_documents_updated_at BEFORE UPDATE ON public.vault_documents
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- SOS events
CREATE TABLE public.sos_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  group_id uuid REFERENCES public.family_groups(id) ON DELETE SET NULL,
  event_type text NOT NULL DEFAULT 'emergency',
  message text,
  latitude double precision,
  longitude double precision,
  status text NOT NULL DEFAULT 'active',
  recipients_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sos_events TO authenticated;
GRANT ALL ON public.sos_events TO service_role;
ALTER TABLE public.sos_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own SOS events" ON public.sos_events
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Family members can view SOS events" ON public.sos_events
  FOR SELECT USING (
    group_id IS NOT NULL AND public.is_family_member(group_id, auth.uid())
  );

-- Caregiver permissions matrix
CREATE TABLE public.caregiver_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  caregiver_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  can_view_medicines boolean NOT NULL DEFAULT true,
  can_manage_medicines boolean NOT NULL DEFAULT false,
  can_view_vault boolean NOT NULL DEFAULT false,
  can_manage_vault boolean NOT NULL DEFAULT false,
  can_view_reminders boolean NOT NULL DEFAULT true,
  can_receive_sos boolean NOT NULL DEFAULT true,
  can_book_appointments boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(owner_id, caregiver_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.caregiver_permissions TO authenticated;
GRANT ALL ON public.caregiver_permissions TO service_role;
ALTER TABLE public.caregiver_permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner manages permissions" ON public.caregiver_permissions
  FOR ALL USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Caregiver can view own permissions" ON public.caregiver_permissions
  FOR SELECT USING (auth.uid() = caregiver_id);

CREATE TRIGGER update_caregiver_permissions_updated_at BEFORE UPDATE ON public.caregiver_permissions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Doctors directory
CREATE TABLE public.doctors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  specialty text NOT NULL,
  qualifications text,
  clinic_name text,
  city text,
  phone text,
  email text,
  bio text,
  avatar_url text,
  years_experience integer,
  rating numeric(2,1) DEFAULT 4.5,
  available boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.doctors TO anon, authenticated;
GRANT ALL ON public.doctors TO service_role;
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view doctors" ON public.doctors FOR SELECT USING (true);
CREATE POLICY "Doctors update own record" ON public.doctors
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER update_doctors_updated_at BEFORE UPDATE ON public.doctors
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Appointments
CREATE TABLE public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  scheduled_at timestamptz NOT NULL,
  duration_minutes integer NOT NULL DEFAULT 30,
  reason text,
  status text NOT NULL DEFAULT 'pending',
  mode text NOT NULL DEFAULT 'in_person',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.appointments TO authenticated;
GRANT ALL ON public.appointments TO service_role;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patient manages own appointments" ON public.appointments
  FOR ALL USING (auth.uid() = patient_id) WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Doctor views own appointments" ON public.appointments
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = doctor_id AND d.user_id = auth.uid())
  );

CREATE POLICY "Doctor updates own appointments" ON public.appointments
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = doctor_id AND d.user_id = auth.uid())
  );

CREATE TRIGGER update_appointments_updated_at BEFORE UPDATE ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed doctors
INSERT INTO public.doctors (full_name, specialty, qualifications, clinic_name, city, years_experience, rating, bio) VALUES
('Dr. Priya Sharma', 'General Physician', 'MBBS, MD', 'CityCare Clinic', 'Mumbai', 12, 4.8, 'Family medicine specialist focused on preventive care.'),
('Dr. Rajesh Kumar', 'Cardiologist', 'MBBS, DM Cardiology', 'HeartCare Hospital', 'Delhi', 18, 4.9, 'Interventional cardiologist with expertise in complex procedures.'),
('Dr. Anjali Verma', 'Pediatrician', 'MBBS, MD Paediatrics', 'Little Wonders Clinic', 'Bangalore', 10, 4.7, 'Child health and vaccination specialist.'),
('Dr. Sanjay Patel', 'Dermatologist', 'MBBS, MD Dermatology', 'SkinFirst', 'Ahmedabad', 8, 4.6, 'Skin, hair, and cosmetic dermatology.'),
('Dr. Meera Iyer', 'Endocrinologist', 'MBBS, DM Endocrinology', 'Wellness Endo Center', 'Chennai', 14, 4.8, 'Diabetes and thyroid disorders expert.');