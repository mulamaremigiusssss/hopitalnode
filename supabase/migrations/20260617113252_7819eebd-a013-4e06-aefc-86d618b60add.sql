
-- Profiles (one per facility/user)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  facility_name TEXT NOT NULL,
  sub_county TEXT,
  facility_type TEXT,
  contact_name TEXT,
  role TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_select_all_auth" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Assessments
CREATE TABLE public.assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  facility_name TEXT NOT NULL,
  sub_county TEXT,
  risk_identification INT NOT NULL DEFAULT 0,
  legal_awareness INT NOT NULL DEFAULT 0,
  compliance_monitoring INT NOT NULL DEFAULT 0,
  role_based_profiling INT NOT NULL DEFAULT 0,
  third_party_vetting INT NOT NULL DEFAULT 0,
  governance_structures INT NOT NULL DEFAULT 0,
  policies_procedures INT NOT NULL DEFAULT 0,
  reporting_redress INT NOT NULL DEFAULT 0,
  technological_safeguards INT NOT NULL DEFAULT 0,
  continuous_review INT NOT NULL DEFAULT 0,
  total_score INT NOT NULL DEFAULT 0,
  risk_level TEXT NOT NULL,
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.assessments TO authenticated;
GRANT ALL ON public.assessments TO service_role;
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "assessments_select_all_auth" ON public.assessments FOR SELECT TO authenticated USING (true);
CREATE POLICY "assessments_insert_own" ON public.assessments FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "assessments_update_own" ON public.assessments FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "assessments_delete_own" ON public.assessments FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX assessments_user_idx ON public.assessments(user_id);
CREATE INDEX assessments_created_idx ON public.assessments(created_at DESC);
