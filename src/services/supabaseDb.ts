import { supabase } from '../lib/supabase';
import {
  User,
  Role,
  ClassRoom,
  Subject,
  Assignment,
  Submission,
  GradebookEntry,
  TaskType,
  TaskCategory,
  SubmissionStatus,
} from '../types';

export type DbSyncStatus = 'CONNECTING' | 'CONNECTED' | 'ERROR';

export interface SchoolSetting {
  kunci: string;
  nilai: string;
  keterangan?: string;
}

export interface SupabaseRealData {
  siswaUsers: User[];
  guruUsers: User[];
  classes: ClassRoom[];
  subjects: Subject[];
  assignments: Assignment[];
  submissions: Submission[];
  gradebook: GradebookEntry[];
  settings: SchoolSetting[];
  totalSiswaCount: number;
  totalGuruCount: number;
  totalKelasCount: number;
}

// ============================================================================
// ID & FORMAT NORMALIZATION HELPERS
// ============================================================================

export function normalizeClassId(rawClassId?: string): string {
  if (!rawClassId) return 'X-1';
  if (rawClassId.startsWith('cls-')) {
    return rawClassId.replace(/^cls-/i, '').toUpperCase();
  }
  return rawClassId;
}

export function normalizeLegacyStudentId(rawStudentId: string): string {
  if (rawStudentId.startsWith('student-xi-')) {
    const num = Number(rawStudentId.replace('student-xi-', ''));
    if (!Number.isNaN(num)) {
      return `S-${String(352 + num).padStart(4, '0')}`;
    }
  }
  if (rawStudentId.startsWith('student-')) {
    const num = Number(rawStudentId.replace('student-', ''));
    if (!Number.isNaN(num)) {
      return `S-${String(num).padStart(4, '0')}`;
    }
  }
  return rawStudentId;
}

function mapPeranToRole(peran?: string | null): Role {
  const normalized = (peran || 'guru').trim().toUpperCase();
  if (normalized === 'SISWA') return 'SISWA';
  if (normalized === 'WALI_KELAS' || normalized === 'WALI KELAS') return 'WALI_KELAS';
  if (normalized === 'BK' || normalized === 'GURU_BK') return 'BK';
  if (normalized === 'TU' || normalized === 'TATA_USAHA') return 'TU';
  if (normalized === 'KEPALA_SEKOLAH' || normalized === 'KEPSEK') return 'KEPALA_SEKOLAH';
  if (normalized === 'ADMIN') return 'ADMIN';
  return 'GURU';
}

function parseGradeLevel(tingkat?: string | null): number {
  const t = (tingkat || '').trim().toUpperCase();
  if (t === 'XII' || t === '12') return 12;
  if (t === 'XI' || t === '11') return 11;
  return 10;
}

function makeSlugEmail(name: string, id: string): string {
  const clean = name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'user';
  return `${clean}.${id.toLowerCase()}@sman1kandangan.sch.id`;
}

// ============================================================================
// PAGINATED FETCH HELPER
// ============================================================================

async function fetchAllRows<T>(
  table: string,
  orderColumn?: string,
  ascending = true
): Promise<T[]> {
  const pageSize = 1000;
  let from = 0;
  const rows: T[] = [];

  while (true) {
    let query = supabase.from(table).select('*').range(from, from + pageSize - 1);
    if (orderColumn) {
      query = query.order(orderColumn, { ascending });
    }
    const { data, error } = await query;
    if (error) throw error;
    if (!data || data.length === 0) break;

    rows.push(...(data as T[]));
    if (data.length < pageSize) break;
    from += pageSize;
  }

  return rows;
}

// ============================================================================
// FETCH ALL REAL SCHOOL DATA FROM SUPABASE
// ============================================================================

export async function fetchRealSchoolDataFromSupabase(): Promise<SupabaseRealData> {
  const [
    rawSiswa,
    rawGuru,
    rawKelas,
    rawMapel,
    rawTugas,
    rawPengumpulan,
    rawNilai,
    rawPengaturan,
  ] = await Promise.all([
    fetchAllRows<any>('siswa', 'id_user', true),
    fetchAllRows<any>('guru', 'id_user', true),
    fetchAllRows<any>('kelas', 'kelas_id', true),
    fetchAllRows<any>('mapel', 'mapel_id', true).catch(() => []),
    fetchAllRows<any>('tugas', 'tugas_id', false).catch(() => []),
    fetchAllRows<any>('pengumpulan', 'pengumpulan_id', false).catch(() => []),
    fetchAllRows<any>('nilai', 'nilai_id', false).catch(() => []),
    fetchAllRows<any>('pengaturan', 'kunci', true).catch(() => []),
  ]);

  const guruById = new Map<string, any>();
  rawGuru.forEach((g) => guruById.set(g.id_user, g));

  const guruUsers: User[] = rawGuru.map((g) => ({
    id: g.id_user,
    name: g.nama,
    email: g.email || makeSlugEmail(g.nama, g.id_user),
    identifierNumber: g.id_user,
    role: mapPeranToRole(g.peran),
    avatarUrl:
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=120&auto=format&fit=crop&q=80',
  }));

  const siswaUsers: User[] = rawSiswa.map((s) => {
    const isKelas12 = (s.tingkat || '').toUpperCase() === 'XII';
    const isMale = (s.jenis_kelamin || '').toLowerCase().includes('laki');
    return {
      id: s.id_user,
      name: s.nama,
      email: makeSlugEmail(s.nama, s.id_user),
      identifierNumber: s.nisn || s.id_user,
      role: 'SISWA' as const,
      classId: s.kelas_id,
      className: s.kelas_id,
      // Kelas XII tidak memakai foto karena akan lulus
      avatarUrl: isKelas12
        ? undefined
        : isMale
        ? 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=120&auto=format&fit=crop&q=80'
        : 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80',
    };
  });

  const siswaById = new Map<string, User>();
  siswaUsers.forEach((u) => siswaById.set(u.id, u));

  const classes: ClassRoom[] = rawKelas.map((k) => {
    const wali = k.wali_kelas_id ? guruById.get(k.wali_kelas_id) : undefined;
    return {
      id: k.kelas_id,
      name: k.kelas_id,
      gradeLevel: parseGradeLevel(k.tingkat),
      academicYear: k.tahun_ajaran || '2026/2027',
      semester: (k.semester || '').toLowerCase() === 'genap' ? 2 : 1,
      homeroomTeacherId: k.wali_kelas_id ?? undefined,
      homeroomTeacherName: wali?.nama || 'Wali Kelas SMAN 1 Kandangan',
    };
  });

  const subjects: Subject[] = rawMapel.map((m, idx) => {
    const defaultTeacher = guruUsers[idx % Math.max(guruUsers.length, 1)];
    return {
      id: m.mapel_id,
      code: m.mapel_id,
      name: m.nama_mapel,
      teacherId: defaultTeacher?.id || 'G-001',
      teacherName: defaultTeacher?.name || 'Guru Mapel',
    };
  });

  const assignments: Assignment[] = rawTugas.map((t) => {
    const creator = t.dibuat_oleh ? guruById.get(t.dibuat_oleh) : undefined;
    return {
      id: t.tugas_id,
      title: t.judul,
      description: t.deskripsi || '',
      type: (t.jenis as TaskType) || 'LKPD_ESAI',
      category: (t.kategori as TaskCategory) || 'TENGGAT',
      deadline: t.tenggat || new Date().toISOString(),
      subjectId: 'sbj-umum',
      subjectName: 'Mata Pelajaran',
      classId: classes[0]?.id || 'X-1',
      className: classes[0]?.name || 'X-1',
      teacherId: t.dibuat_oleh || guruUsers[0]?.id || 'G-001',
      teacherName: creator?.nama || guruUsers[0]?.name || 'Guru Mapel',
      isAnswerKeyLocked: Boolean(t.kunci_terkunci),
      createdAt: t.tenggat || new Date().toISOString(),
    };
  });

  const submissions: Submission[] = rawPengumpulan.map((p) => {
    const student = siswaById.get(p.siswa_id);
    return {
      id: p.pengumpulan_id,
      assignmentId: p.tugas_id,
      studentId: p.siswa_id,
      studentName: student?.name || p.siswa_id,
      studentNis: student?.identifierNumber || '',
      status: (p.status as SubmissionStatus) || 'DIKUMPULKAN',
      submittedAt: p.waktu_kumpul ?? undefined,
    };
  });

  const subById = new Map<string, Submission>();
  submissions.forEach((s) => subById.set(s.id, s));

  const assignmentById = new Map<string, Assignment>();
  assignments.forEach((a) => assignmentById.set(a.id, a));

  const gradebook: GradebookEntry[] = rawNilai.map((n) => {
    const linkedSub = n.pengumpulan_id ? subById.get(n.pengumpulan_id) : undefined;
    const linkedTask = linkedSub ? assignmentById.get(linkedSub.assignmentId) : undefined;
    if (linkedSub && linkedSub.score === undefined && n.nilai !== null && n.nilai !== undefined) {
      linkedSub.score = Number(n.nilai);
      linkedSub.status = 'DINILAI';
      linkedSub.gradedAt = n.waktu_nilai ?? undefined;
      linkedSub.gradedById = n.dinilai_oleh ?? undefined;
    }
    return {
      id: n.nilai_id,
      studentId: linkedSub?.studentId || '',
      studentName: linkedSub?.studentName || 'Siswa',
      studentNis: linkedSub?.studentNis || '',
      classId: n.kelas_id || 'X-1',
      subjectId: linkedTask?.subjectId || 'sbj-umum',
      subjectName: linkedTask?.subjectName || 'Mata Pelajaran',
      assignmentId: linkedSub?.assignmentId || '',
      assignmentTitle: linkedTask?.title || 'Tugas',
      taskCategory: linkedTask?.category || 'TENGGAT',
      score: Number(n.nilai || 0),
      isAutoSynced: true,
      syncedAt: n.waktu_nilai || new Date().toISOString(),
    };
  });

  const settings: SchoolSetting[] = rawPengaturan.map((p) => ({
    kunci: p.kunci,
    nilai: p.nilai,
    keterangan: p.keterangan ?? undefined,
  }));

  return {
    siswaUsers,
    guruUsers,
    classes,
    subjects,
    assignments,
    submissions,
    gradebook,
    settings,
    totalSiswaCount: siswaUsers.length,
    totalGuruCount: guruUsers.length,
    totalKelasCount: classes.length,
  };
}

// ============================================================================
// WRITE HELPERS (MATCHING VERIFIED SUPABASE COLUMNS)
// ============================================================================

export async function persistAssignmentToSupabase(
  assignment: Assignment,
  fallbackGuruId: string = 'G-001'
): Promise<void> {
  try {
    const teacherId = assignment.teacherId.startsWith('G-')
      ? assignment.teacherId
      : fallbackGuruId;

    const { error } = await supabase.from('tugas').upsert(
      {
        tugas_id: assignment.id,
        judul: assignment.title,
        deskripsi: assignment.description,
        jenis: assignment.type,
        kategori: assignment.category,
        tenggat: assignment.deadline,
        kunci_terkunci: Boolean(assignment.isAnswerKeyLocked),
        status: 'Aktif',
        dibuat_oleh: teacherId,
      },
      { onConflict: 'tugas_id' }
    );
    if (error) {
      console.warn('[Supabase] Gagal menyimpan tugas ke tabel tugas:', error.message);
    }
  } catch (err) {
    console.warn('[Supabase] Exception persistAssignment:', err);
  }
}

export async function persistSubmissionToSupabase(submission: Submission): Promise<void> {
  try {
    const { error } = await supabase.from('pengumpulan').upsert(
      {
        pengumpulan_id: submission.id,
        tugas_id: submission.assignmentId,
        siswa_id: submission.studentId,
        status: submission.status,
        waktu_kumpul: submission.submittedAt || new Date().toISOString(),
      },
      { onConflict: 'pengumpulan_id' }
    );
    if (error) {
      console.warn('[Supabase] Gagal menyimpan pengumpulan ke tabel pengumpulan:', error.message);
    }
  } catch (err) {
    console.warn('[Supabase] Exception persistSubmission:', err);
  }
}

export async function persistNilaiToSupabase(
  entry: GradebookEntry,
  pengumpulanId: string,
  gradedById: string = 'G-001'
): Promise<void> {
  try {
    const penilaiId = gradedById.startsWith('G-') ? gradedById : 'G-001';
    const { error } = await supabase.from('nilai').upsert(
      {
        nilai_id: entry.id,
        pengumpulan_id: pengumpulanId,
        kelas_id: normalizeClassId(entry.classId),
        nilai: entry.score,
        waktu_nilai: entry.syncedAt || new Date().toISOString(),
        dinilai_oleh: penilaiId,
      },
      { onConflict: 'nilai_id' }
    );
    if (error) {
      console.warn('[Supabase] Gagal menyimpan nilai ke tabel nilai:', error.message);
    }
  } catch (err) {
    console.warn('[Supabase] Exception persistNilai:', err);
  }
}
