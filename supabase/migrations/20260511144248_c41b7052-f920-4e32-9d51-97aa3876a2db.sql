
CREATE TABLE public.blood_donors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  name text NOT NULL,
  blood_group text NOT NULL,
  gender text NOT NULL,
  age integer NOT NULL,
  phone text NOT NULL,
  pin_code text NOT NULL,
  city text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_blood_donors_pin ON public.blood_donors (pin_code);
CREATE INDEX idx_blood_donors_group ON public.blood_donors (blood_group);

ALTER TABLE public.blood_donors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view donors"
  ON public.blood_donors FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can register as donor"
  ON public.blood_donors FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Admins can delete donors"
  ON public.blood_donors FOR DELETE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.blood_receivers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  name text NOT NULL,
  gender text NOT NULL,
  required_blood_group text NOT NULL,
  phone text NOT NULL,
  pin_code text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_blood_receivers_created ON public.blood_receivers (created_at DESC);

ALTER TABLE public.blood_receivers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit receiver request"
  ON public.blood_receivers FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Admins can view receivers"
  ON public.blood_receivers FOR SELECT
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete receivers"
  ON public.blood_receivers FOR DELETE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
