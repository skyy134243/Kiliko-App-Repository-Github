-- ============================================================================
-- Kiliko.App RLS & Access Policies for Existing Supabase Tables
-- Proyek Supabase: https://pbhxfttpfxuhptrpxtnz.supabase.co
-- Tabel aktif di database:
--   siswa (1054 baris), guru (56 baris), kelas (30 baris),
--   mapel, tugas, pengumpulan, nilai, surat_bebas_tugas, pengaturan
-- ============================================================================

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'siswa', 'guru', 'kelas', 'mapel',
    'tugas', 'pengumpulan', 'nilai',
    'surat_bebas_tugas', 'pengaturan'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format('DROP POLICY IF EXISTS "Allow public access" ON public.%I;', t);
    EXECUTE format('CREATE POLICY "Allow public access" ON public.%I FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);', t);
  END LOOP;
END $$;
