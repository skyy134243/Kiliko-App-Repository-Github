import { supabase } from '../lib/supabase';
import {
  User,
  ClassRoom,
  Subject,
  Assignment,
  Submission,
  GradebookEntry,
  AttendanceRecord,
  BotAttendanceAlert,
  WhatsAppLog,
} from '../types';

export type DbSyncStatus = 'CONNECTING' | 'CONNECTED' | 'SCHEMA_MISSING' | 'ERROR';

export interface SupabaseSnapshot {
  users: User[];
  classes: ClassRoom[];
  subjects: Subject[];
  assignments: Assignment[];
  submissions: Submission[];
  gradebook: GradebookEntry[];
  attendance: AttendanceRecord[];
  botAlerts: BotAttendanceAlert[];
  waLogs: WhatsAppLog[];
}

// ============================================================================
// ROW MAPPERS (camelCase TypeScript <-> snake_case PostgreSQL)
// ============================================================================

const toUserRow = (u: User) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  identifier_number: u.identifierNumber || '',
  role: u.role,
  avatar_url: u.avatarUrl ?? null,
  class_id: u.classId ?? null,
  class_name: u.className ?? null,
  parent_phone: u.parentPhone ?? null,
  parent_name: u.parentName ?? null,
  is_homeroom_teacher: Boolean(u.isHomeroomTeacher),
  homeroom_class_id: u.homeroomClassId ?? null,
});

const fromUserRow = (r: any): User => ({
  id: r.id,
  name: r.name,
  email: r.email,
  identifierNumber: r.identifier_number || '',
  role: r.role,
  avatarUrl: r.avatar_url ?? undefined,
  classId: r.class_id ?? undefined,
  className: r.class_name ?? undefined,
  parentPhone: r.parent_phone ?? undefined,
  parentName: r.parent_name ?? undefined,
  isHomeroomTeacher: Boolean(r.is_homeroom_teacher),
  homeroomClassId: r.homeroom_class_id ?? undefined,
});

const toClassRow = (c: ClassRoom) => ({
  id: c.id,
  name: c.name,
  grade_level: c.gradeLevel,
  academic_year: c.academicYear,
  semester: c.semester,
  homeroom_teacher_id: c.homeroomTeacherId ?? null,
  homeroom_teacher_name: c.homeroomTeacherName ?? null,
});

const fromClassRow = (r: any): ClassRoom => ({
  id: r.id,
  name: r.name,
  gradeLevel: Number(r.grade_level),
  academicYear: r.academic_year,
  semester: Number(r.semester),
  homeroomTeacherId: r.homeroom_teacher_id ?? undefined,
  homeroomTeacherName: r.homeroom_teacher_name ?? undefined,
});

const toSubjectRow = (s: Subject) => ({
  id: s.id,
  code: s.code,
  name: s.name,
  teacher_id: s.teacherId,
  teacher_name: s.teacherName,
});

const fromSubjectRow = (r: any): Subject => ({
  id: r.id,
  code: r.code,
  name: r.name,
  teacherId: r.teacher_id,
  teacherName: r.teacher_name,
});

const toAssignmentRow = (a: Assignment) => ({
  id: a.id,
  title: a.title,
  description: a.description,
  type: a.type,
  category: a.category,
  deadline: a.deadline,
  subject_id: a.subjectId,
  subject_name: a.subjectName,
  class_id: a.classId,
  class_name: a.className,
  teacher_id: a.teacherId,
  teacher_name: a.teacherName,
  attachment_url: a.attachmentUrl ?? null,
  allow_late_submission: Boolean(a.allowLateSubmission),
  late_penalty_per_day: a.latePenaltyPerDay ?? 0,
  is_answer_key_locked: Boolean(a.isAnswerKeyLocked),
  questions: a.questions ?? null,
  created_at: a.createdAt,
});

const fromAssignmentRow = (r: any): Assignment => ({
  id: r.id,
  title: r.title,
  description: r.description,
  type: r.type,
  category: r.category,
  deadline: r.deadline,
  subjectId: r.subject_id,
  subjectName: r.subject_name,
  classId: r.class_id,
  className: r.class_name,
  teacherId: r.teacher_id,
  teacherName: r.teacher_name,
  attachmentUrl: r.attachment_url ?? undefined,
  allowLateSubmission: r.allow_late_submission ?? undefined,
  latePenaltyPerDay: r.late_penalty_per_day !== null && r.late_penalty_per_day !== undefined
    ? Number(r.late_penalty_per_day)
    : undefined,
  isAnswerKeyLocked: r.is_answer_key_locked ?? undefined,
  questions: r.questions ?? undefined,
  createdAt: r.created_at,
});

const toSubmissionRow = (s: Submission) => ({
  id: s.id,
  assignment_id: s.assignmentId,
  student_id: s.studentId,
  student_name: s.studentName,
  student_nis: s.studentNis || '',
  status: s.status,
  submitted_at: s.submittedAt ?? null,
  is_late: Boolean(s.isLate),
  photo_answer_url: s.photoAnswerUrl ?? null,
  compressed_size_kb: s.compressedSizeKb ?? null,
  original_size_mb: s.originalSizeMb ?? null,
  text_content: s.textContent ?? null,
  selected_answers: s.selectedAnswers ?? null,
  attachment_urls: s.attachmentUrls ?? null,
  group_id: s.groupId ?? null,
  group_name: s.groupName ?? null,
  group_members: s.groupMembers ?? null,
  score: s.score ?? null,
  teacher_feedback: s.teacherFeedback ?? null,
  graded_at: s.gradedAt ?? null,
  graded_by_id: s.gradedById ?? null,
  is_remedial: Boolean(s.isRemedial),
  remedial_score: s.remedialScore ?? null,
});

const fromSubmissionRow = (r: any): Submission => ({
  id: r.id,
  assignmentId: r.assignment_id,
  studentId: r.student_id,
  studentName: r.student_name,
  studentNis: r.student_nis || '',
  status: r.status,
  submittedAt: r.submitted_at ?? undefined,
  isLate: r.is_late ?? undefined,
  photoAnswerUrl: r.photo_answer_url ?? undefined,
  compressedSizeKb: r.compressed_size_kb !== null && r.compressed_size_kb !== undefined
    ? Number(r.compressed_size_kb)
    : undefined,
  originalSizeMb: r.original_size_mb !== null && r.original_size_mb !== undefined
    ? Number(r.original_size_mb)
    : undefined,
  textContent: r.text_content ?? undefined,
  selectedAnswers: r.selected_answers ?? undefined,
  attachmentUrls: r.attachment_urls ?? undefined,
  groupId: r.group_id ?? undefined,
  groupName: r.group_name ?? undefined,
  groupMembers: r.group_members ?? undefined,
  score: r.score !== null && r.score !== undefined ? Number(r.score) : undefined,
  teacherFeedback: r.teacher_feedback ?? undefined,
  gradedAt: r.graded_at ?? undefined,
  gradedById: r.graded_by_id ?? undefined,
  isRemedial: r.is_remedial ?? undefined,
  remedialScore: r.remedial_score !== null && r.remedial_score !== undefined
    ? Number(r.remedial_score)
    : undefined,
});

const toGradebookRow = (g: GradebookEntry) => ({
  id: g.id,
  student_id: g.studentId,
  student_name: g.studentName,
  student_nis: g.studentNis || '',
  class_id: g.classId,
  subject_id: g.subjectId,
  subject_name: g.subjectName,
  assignment_id: g.assignmentId,
  assignment_title: g.assignmentTitle,
  task_category: g.taskCategory,
  score: g.score,
  is_auto_synced: g.isAutoSynced,
  synced_at: g.syncedAt,
  assessment_type: g.assessmentType ?? null,
  learning_objective: g.learningObjective ?? null,
});

const fromGradebookRow = (r: any): GradebookEntry => ({
  id: r.id,
  studentId: r.student_id,
  studentName: r.student_name,
  studentNis: r.student_nis || '',
  classId: r.class_id,
  subjectId: r.subject_id,
  subjectName: r.subject_name,
  assignmentId: r.assignment_id,
  assignmentTitle: r.assignment_title,
  taskCategory: r.task_category,
  score: Number(r.score),
  isAutoSynced: Boolean(r.is_auto_synced),
  syncedAt: r.synced_at,
  assessmentType: r.assessment_type ?? undefined,
  learningObjective: r.learning_objective ?? undefined,
});

const toAttendanceRow = (a: AttendanceRecord) => ({
  id: a.id,
  date: a.date,
  period_number: a.periodNumber,
  subject_id: a.subjectId,
  subject_name: a.subjectName,
  class_id: a.classId,
  student_id: a.studentId,
  student_name: a.studentName,
  status: a.status,
  reason: a.reason ?? null,
  recorded_by_teacher_id: a.recordedByTeacherId,
});

const fromAttendanceRow = (r: any): AttendanceRecord => ({
  id: r.id,
  date: r.date,
  periodNumber: Number(r.period_number),
  subjectId: r.subject_id,
  subjectName: r.subject_name,
  classId: r.class_id,
  studentId: r.student_id,
  studentName: r.student_name,
  status: r.status,
  reason: r.reason ?? undefined,
  recordedByTeacherId: r.recorded_by_teacher_id,
});

const toBotAlertRow = (b: BotAttendanceAlert) => ({
  id: b.id,
  date: b.date,
  student_id: b.studentId,
  student_name: b.studentName,
  student_class: b.studentClass,
  total_absences: b.totalAbsences,
  alpa_count: b.alpaCount,
  priority: b.priority,
  details: b.details,
  follow_up_status: b.followUpStatus,
  bk_notes: b.bkNotes ?? null,
  resolved_at: b.resolvedAt ?? null,
  resolved_by_name: b.resolvedByName ?? null,
  wa_sent_to_parent: Boolean(b.waSentToParent),
});

const fromBotAlertRow = (r: any): BotAttendanceAlert => ({
  id: r.id,
  date: r.date,
  studentId: r.student_id,
  studentName: r.student_name,
  studentClass: r.student_class,
  totalAbsences: Number(r.total_absences),
  alpaCount: Number(r.alpa_count),
  priority: r.priority,
  details: r.details || [],
  followUpStatus: r.follow_up_status,
  bkNotes: r.bk_notes ?? undefined,
  resolvedAt: r.resolved_at ?? undefined,
  resolvedByName: r.resolved_by_name ?? undefined,
  waSentToParent: Boolean(r.wa_sent_to_parent),
});

const toWaLogRow = (w: WhatsAppLog) => ({
  id: w.id,
  recipient_phone: w.recipientPhone,
  recipient_name: w.recipientName,
  student_name: w.studentName,
  student_nis: w.studentNis || '',
  class_name: w.className,
  type: w.type,
  message: w.message,
  sent_at: w.sentAt,
  status: w.status,
});

const fromWaLogRow = (r: any): WhatsAppLog => ({
  id: r.id,
  recipientPhone: r.recipient_phone,
  recipientName: r.recipient_name,
  studentName: r.student_name,
  studentNis: r.student_nis || '',
  className: r.class_name,
  type: r.type,
  message: r.message,
  sentAt: r.sent_at,
  status: r.status,
});

// ============================================================================
// PAGINATED FETCH & CHUNKED UPSERT HELPERS
// ============================================================================

async function fetchAllRows<T>(
  table: string,
  mapper: (row: any) => T,
  orderColumn?: string,
  ascending = false
): Promise<T[]> {
  const pageSize = 1000;
  let from = 0;
  const results: T[] = [];

  while (true) {
    let query = supabase.from(table).select('*').range(from, from + pageSize - 1);
    if (orderColumn) {
      query = query.order(orderColumn, { ascending });
    }
    const { data, error } = await query;
    if (error) throw error;
    if (!data || data.length === 0) break;

    results.push(...data.map(mapper));
    if (data.length < pageSize) break;
    from += pageSize;
  }

  return results;
}

async function upsertInChunks(table: string, rows: Record<string, any>[], chunkSize = 150) {
  if (rows.length === 0) return;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const { error } = await supabase.from(table).upsert(chunk, { onConflict: 'id' });
    if (error) throw error;
  }
}

// ============================================================================
// PUBLIC DATABASE OPERATIONS
// ============================================================================

export async function checkSchemaAndCount(): Promise<{
  status: 'READY' | 'NEEDS_SEED' | 'SCHEMA_MISSING' | 'ERROR';
  message: string;
}> {
  try {
    const { count, error } = await supabase
      .from('kiliko_users')
      .select('id', { count: 'exact', head: true });

    if (error) {
      const msg = error.message || '';
      if (error.code === 'PGRST205' || msg.includes('Could not find the table') || msg.includes('does not exist')) {
        return {
          status: 'SCHEMA_MISSING',
          message: 'Tabel Kiliko belum dibuat di Supabase. Jalankan file supabase-schema.sql di SQL Editor Supabase.',
        };
      }
      return { status: 'ERROR', message: error.message };
    }

    if (!count || count === 0) {
      return {
        status: 'NEEDS_SEED',
        message: 'Tabel Supabase siap, belum ada data. Mengisi data awal sekolah...',
      };
    }

    return {
      status: 'READY',
      message: `Terhubung ke Supabase (${count} akun terdaftar)`,
    };
  } catch (err: any) {
    return {
      status: 'ERROR',
      message: err?.message || 'Gagal menghubungi server Supabase',
    };
  }
}

export async function fetchAllFromSupabase(): Promise<SupabaseSnapshot> {
  const [
    users,
    classes,
    subjects,
    assignments,
    submissions,
    gradebook,
    attendance,
    botAlerts,
    waLogs,
  ] = await Promise.all([
    fetchAllRows('kiliko_users', fromUserRow),
    fetchAllRows('kiliko_classes', fromClassRow),
    fetchAllRows('kiliko_subjects', fromSubjectRow),
    fetchAllRows('kiliko_assignments', fromAssignmentRow, 'created_at', false),
    fetchAllRows('kiliko_submissions', fromSubmissionRow),
    fetchAllRows('kiliko_gradebook', fromGradebookRow, 'synced_at', false),
    fetchAllRows('kiliko_attendance', fromAttendanceRow, 'date', false),
    fetchAllRows('kiliko_bot_alerts', fromBotAlertRow, 'date', false),
    fetchAllRows('kiliko_wa_logs', fromWaLogRow, 'sent_at', false),
  ]);

  return {
    users,
    classes,
    subjects,
    assignments,
    submissions,
    gradebook,
    attendance,
    botAlerts,
    waLogs,
  };
}

export async function seedInitialDataToSupabase(snapshot: SupabaseSnapshot): Promise<void> {
  await upsertInChunks('kiliko_classes', snapshot.classes.map(toClassRow));
  await upsertInChunks('kiliko_subjects', snapshot.subjects.map(toSubjectRow));
  await upsertInChunks('kiliko_users', snapshot.users.map(toUserRow));
  await upsertInChunks('kiliko_assignments', snapshot.assignments.map(toAssignmentRow));
  await upsertInChunks('kiliko_submissions', snapshot.submissions.map(toSubmissionRow));
  await upsertInChunks('kiliko_gradebook', snapshot.gradebook.map(toGradebookRow));
  await upsertInChunks('kiliko_attendance', snapshot.attendance.map(toAttendanceRow));
  await upsertInChunks('kiliko_bot_alerts', snapshot.botAlerts.map(toBotAlertRow));
  await upsertInChunks('kiliko_wa_logs', snapshot.waLogs.map(toWaLogRow));
}

export async function resetSupabaseToDefaults(snapshot: SupabaseSnapshot): Promise<void> {
  const tables = [
    'kiliko_wa_logs',
    'kiliko_bot_alerts',
    'kiliko_attendance',
    'kiliko_gradebook',
    'kiliko_submissions',
    'kiliko_assignments',
    'kiliko_users',
    'kiliko_subjects',
    'kiliko_classes',
  ];

  for (const table of tables) {
    const { error } = await supabase.from(table).delete().neq('id', '');
    if (error) throw error;
  }

  await seedInitialDataToSupabase(snapshot);
}

// Individual persistence helpers
export async function persistAssignment(assignment: Assignment): Promise<void> {
  const { error } = await supabase
    .from('kiliko_assignments')
    .upsert(toAssignmentRow(assignment), { onConflict: 'id' });
  if (error) console.error('[Supabase] Error saving assignment:', error.message);
}

export async function persistSubmission(submission: Submission): Promise<void> {
  const { error } = await supabase
    .from('kiliko_submissions')
    .upsert(toSubmissionRow(submission), { onConflict: 'id' });
  if (error) console.error('[Supabase] Error saving submission:', error.message);
}

export async function persistGradebookEntries(entries: GradebookEntry[]): Promise<void> {
  if (entries.length === 0) return;
  try {
    await upsertInChunks('kiliko_gradebook', entries.map(toGradebookRow));
  } catch (error: any) {
    console.error('[Supabase] Error saving gradebook:', error?.message);
  }
}

export async function persistAttendanceRecords(records: AttendanceRecord[]): Promise<void> {
  if (records.length === 0) return;
  try {
    await upsertInChunks('kiliko_attendance', records.map(toAttendanceRow));
  } catch (error: any) {
    console.error('[Supabase] Error saving attendance:', error?.message);
  }
}

export async function persistBotAlerts(alerts: BotAttendanceAlert[]): Promise<void> {
  if (alerts.length === 0) return;
  try {
    await upsertInChunks('kiliko_bot_alerts', alerts.map(toBotAlertRow));
  } catch (error: any) {
    console.error('[Supabase] Error saving bot alerts:', error?.message);
  }
}

export async function persistWaLog(log: WhatsAppLog): Promise<void> {
  const { error } = await supabase
    .from('kiliko_wa_logs')
    .upsert(toWaLogRow(log), { onConflict: 'id' });
  if (error) console.error('[Supabase] Error saving WA log:', error.message);
}
