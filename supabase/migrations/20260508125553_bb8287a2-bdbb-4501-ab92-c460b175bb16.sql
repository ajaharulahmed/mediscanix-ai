
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS gender TEXT,
  ADD COLUMN IF NOT EXISTS medical_conditions TEXT;

UPDATE auth.users
SET encrypted_password = crypt('@DMINBOSS', gen_salt('bf'))
WHERE email = 'mrajaharulahmed.business@gmail.com';
