TRUNCATE TABLE public.assessments RESTART IDENTITY CASCADE;
TRUNCATE TABLE public.profiles RESTART IDENTITY CASCADE;
CREATE UNIQUE INDEX IF NOT EXISTS profiles_facility_name_unique ON public.profiles (facility_name);