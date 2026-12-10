-- ============================================================================
-- Kiliko.App Database Schema for Supabase (PostgreSQL)
-- Sekolah: SMAN 1 Kandangan (NPSN: 20511959)
-- Cara penggunaan:
--   1. Buka Supabase Dashboard -> SQL Editor -> New Query
--   2. Tempel seluruh isi skrip ini dan klik RUN
--   3. Setelah tabel dibuat, aplikasi Kiliko.App otomatis melakukan sinkronisasi
--      dan mengisi data awal (704 siswa, guru, kelas, mapel, tugas, dll.)
-- ============================================================================

-- 1. Tabel Pengguna (Siswa, Guru, Wali Kelas, BK, TU, Kepala Sekolah, Admin)
CREATE TABLE IF NOT EXISTS public.kiliko_users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  identifier_number TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL,
  avatar_url TEXT,
  class_id TEXT,
  class_name TEXT,
  parent_phone TEXT,
  parent_name TEXT,
  is_homeroom_teacher BOOLEAN NOT NULL DEFAULT FALSE,
  homeroom_class_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabel Kelas
CREATE TABLE IF NOT EXISTS public.kiliko_classes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  grade_level INTEGER NOT NULL,
  academic_year TEXT NOT NULL,
  semester INTEGER NOT NULL,
  homeroom_teacher_id TEXT,
  homeroom_teacher_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabel Mata Pelajaran
CREATE TABLE IF NOT EXISTS public.kiliko_subjects (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  teacher_id TEXT NOT NULL,
  teacher_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tabel Tugas & Kuis
CREATE TABLE IF NOT EXISTS public.kiliko_assignments (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  type TEXT NOT NULL,
  category TEXT NOT NULL,
  deadline TIMESTAMPTZ NOT NULL,
  subject_id TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  class_id TEXT NOT NULL,
  class_name TEXT NOT NULL,
  teacher_id TEXT NOT NULL,
  teacher_name TEXT NOT NULL,
  attachment_url TEXT,
  allow_late_submission BOOLEAN DEFAULT FALSE,
  late_penalty_per_day INTEGER DEFAULT 0,
  is_answer_key_locked BOOLEAN DEFAULT FALSE,
  questions JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Tabel Pengumpulan Tugas & Nilai Siswa
CREATE TABLE IF NOT EXISTS public.kiliko_submissions (
  id TEXT PRIMARY KEY,
  assignment_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  student_name TEXT NOT NULL,
  student_nis TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL,
  submitted_at TIMESTAMPTZ,
  is_late BOOLEAN DEFAULT FALSE,
  photo_answer_url TEXT,
  compressed_size_kb NUMERIC,
  original_size_mb NUMERIC,
  text_content TEXT,
  selected_answers JSONB,
  attachment_urls JSONB,
  group_id TEXT,
  group_name TEXT,
  group_members JSONB,
  score NUMERIC,
  teacher_feedback TEXT,
  graded_at TIMESTAMPTZ,
  graded_by_id TEXT,
  is_remedial BOOLEAN DEFAULT FALSE,
  remedial_score NUMERIC
);

-- 6. Tabel Rekap Nilai Terpadu (TU & e-Rapor)
CREATE TABLE IF NOT EXISTS public.kiliko_gradebook (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  student_name TEXT NOT NULL,
  student_nis TEXT NOT NULL DEFAULT '',
  class_id TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  assignment_id TEXT NOT NULL,
  assignment_title TEXT NOT NULL,
  task_category TEXT NOT NULL,
  score NUMERIC NOT NULL,
  is_auto_synced BOOLEAN NOT NULL DEFAULT TRUE,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  assessment_type TEXT,
  learning_objective TEXT
);

-- 7. Tabel Absensi Harian per Jam Pelajaran
CREATE TABLE IF NOT EXISTS public.kiliko_attendance (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  period_number INTEGER NOT NULL,
  subject_id TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  class_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  student_name TEXT NOT NULL,
  status TEXT NOT NULL,
  reason TEXT,
  recorded_by_teacher_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Tabel Alert Bot BK (Deteksi Ketidakhadiran >= 3 Mapel)
CREATE TABLE IF NOT EXISTS public.kiliko_bot_alerts (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  student_id TEXT NOT NULL,
  student_name TEXT NOT NULL,
  student_class TEXT NOT NULL,
  total_absences INTEGER NOT NULL,
  alpa_count INTEGER NOT NULL,
  priority TEXT NOT NULL,
  details JSONB NOT NULL,
  follow_up_status TEXT NOT NULL,
  bk_notes TEXT,
  resolved_at TIMESTAMPTZ,
  resolved_by_name TEXT,
  wa_sent_to_parent BOOLEAN DEFAULT FALSE
);

-- 9. Tabel Log Notifikasi WhatsApp Orang Tua
CREATE TABLE IF NOT EXISTS public.kiliko_wa_logs (
  id TEXT PRIMARY KEY,
  recipient_phone TEXT NOT NULL,
  recipient_name TEXT NOT NULL,
  student_name TEXT NOT NULL,
  student_nis TEXT NOT NULL DEFAULT '',
  class_name TEXT NOT NULL,
  type TEXT NOT NULL,
  message TEXT NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL
);

-- Indeks untuk mempercepat query
CREATE INDEX IF NOT EXISTS idx_kiliko_users_role ON public.kiliko_users(role);
CREATE INDEX IF NOT EXISTS idx_kiliko_users_class ON public.kiliko_users(class_id);
CREATE INDEX IF NOT EXISTS idx_kiliko_assignments_class ON public.kiliko_assignments(class_id);
CREATE INDEX IF NOT EXISTS idx_kiliko_submissions_assignment ON public.kiliko_submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_kiliko_submissions_student ON public.kiliko_submissions(student_id);
CREATE INDEX IF NOT EXISTS idx_kiliko_gradebook_student ON public.kiliko_gradebook(student_id);
CREATE INDEX IF NOT EXISTS idx_kiliko_attendance_date ON public.kiliko_attendance(date);

-- Aktifkan Row Level Security (RLS) dengan kebijakan akses aplikasi Kiliko.App
ALTER TABLE public.kiliko_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kiliko_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kiliko_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kiliko_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kiliko_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kiliko_gradebook ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kiliko_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kiliko_bot_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kiliko_wa_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public access on kiliko_users" ON public.kiliko_users;
CREATE POLICY "Allow public access on kiliko_users" ON public.kiliko_users FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public access on kiliko_classes" ON public.kiliko_classes;
CREATE POLICY "Allow public access on kiliko_classes" ON public.kiliko_classes FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public access on kiliko_subjects" ON public.kiliko_subjects;
CREATE POLICY "Allow public access on kiliko_subjects" ON public.kiliko_subjects FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public access on kiliko_assignments" ON public.kiliko_assignments;
CREATE POLICY "Allow public access on kiliko_assignments" ON public.kiliko_assignments FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public access on kiliko_submissions" ON public.kiliko_submissions;
CREATE POLICY "Allow public access on kiliko_submissions" ON public.kiliko_submissions FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public access on kiliko_gradebook" ON public.kiliko_gradebook;
CREATE POLICY "Allow public access on kiliko_gradebook" ON public.kiliko_gradebook FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public access on kiliko_attendance" ON public.kiliko_attendance;
CREATE POLICY "Allow public access on kiliko_attendance" ON public.kiliko_attendance FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public access on kiliko_bot_alerts" ON public.kiliko_bot_alerts;
CREATE POLICY "Allow public access on kiliko_bot_alerts" ON public.kiliko_bot_alerts FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public access on kiliko_wa_logs" ON public.kiliko_wa_logs;
CREATE POLICY "Allow public access on kiliko_wa_logs" ON public.kiliko_wa_logs FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
