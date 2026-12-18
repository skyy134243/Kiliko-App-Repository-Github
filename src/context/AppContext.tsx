import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  User,
  Role,
  ClassRoom,
  Subject,
  Assignment,
  Submission,
  AttendanceRecord,
  BotAttendanceAlert,
  GradebookEntry,
  WhatsAppLog,
  AttendanceStatus,
} from '../types';
import {
  INITIAL_USERS,
  INITIAL_ASSIGNMENTS,
  INITIAL_SUBMISSIONS,
  INITIAL_GRADEBOOK,
  INITIAL_ATTENDANCE,
  INITIAL_CLASSES,
  INITIAL_SUBJECTS,
  INITIAL_WA_LOGS,
} from '../data/mockData';
import { evaluateDailyAttendance } from '../services/botEngine';
import { syncSubmissionToGradebook, calculateQuizScore } from '../services/gradingEngine';
import { createAbsenceWaNotification } from '../services/whatsappGateway';
import {
  DbSyncStatus,
  SchoolSetting,
  fetchRealSchoolDataFromSupabase,
  normalizeClassId,
  normalizeLegacyStudentId,
  persistAssignmentToSupabase,
  persistSubmissionToSupabase,
  persistNilaiToSupabase,
} from '../services/supabaseDb';

// NPSN SMAN 1 Kandangan
const SCHOOL_NPSN = '20511959';

interface AppContextType {
  // Database Sync
  dbStatus: DbSyncStatus;
  dbMessage: string;
  lastSyncedAt: string | null;
  schoolSettings: SchoolSetting[];
  supabaseCounts: { siswa: number; guru: number; kelas: number } | null;
  syncWithSupabase: () => Promise<void>;

  // Auth
  isAuthenticated: boolean;
  loginError: string | null;
  isLoggingIn: boolean;
  login: (name: string, npsn: string) => void;
  logout: () => void;

  currentUser: User;
  switchRole: (role: Role) => void;
  users: User[];
  classes: ClassRoom[];
  subjects: Subject[];
  assignments: Assignment[];
  submissions: Submission[];
  gradebook: GradebookEntry[];
  attendance: AttendanceRecord[];
  botAlerts: BotAttendanceAlert[];
  waLogs: WhatsAppLog[];

  // Actions
  createAssignment: (newAssignment: Omit<Assignment, 'id' | 'createdAt'>) => void;
  submitAssignment: (
    assignmentId: string,
    payload: {
      photoAnswerUrl?: string;
      originalSizeMb?: number;
      compressedSizeKb?: number;
      textContent?: string;
      selectedAnswers?: Record<string, string>;
      attachmentUrls?: string[];
      groupId?: string;
      groupName?: string;
      groupMembers?: string[];
    }
  ) => void;
  gradeSubmission: (
    submissionId: string,
    score: number,
    feedback: string
  ) => void;
  directGradeStudent: (
    assignmentId: string,
    studentId: string,
    score: number,
    feedback?: string
  ) => void;
  recordClassAttendance: (
    date: string,
    periodNumber: number,
    subjectId: string,
    records: { studentId: string; status: AttendanceStatus; reason?: string }[]
  ) => void;
  resolveBotAlert: (alertId: string, bkNotes: string) => void;
  sendWhatsAppMessage: (log: WhatsAppLog) => void;
  resetAllData: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const getNormalizedFallbackClasses = (): ClassRoom[] =>
  INITIAL_CLASSES.map((c) => ({
    ...c,
    id: normalizeClassId(c.id),
    name: normalizeClassId(c.id),
  }));

const getNormalizedFallbackAssignments = (): Assignment[] =>
  INITIAL_ASSIGNMENTS.map((a) => ({
    ...a,
    classId: normalizeClassId(a.classId),
    className: normalizeClassId(a.classId),
  }));

const getNormalizedFallbackSubmissions = (): Submission[] =>
  INITIAL_SUBMISSIONS.map((s) => ({
    ...s,
    studentId: normalizeLegacyStudentId(s.studentId),
  }));

const getNormalizedFallbackGradebook = (): GradebookEntry[] =>
  INITIAL_GRADEBOOK.map((g) => ({
    ...g,
    classId: normalizeClassId(g.classId),
    studentId: normalizeLegacyStudentId(g.studentId),
  }));

const getNormalizedFallbackAttendance = (): AttendanceRecord[] =>
  INITIAL_ATTENDANCE.map((r) => ({
    ...r,
    classId: normalizeClassId(r.classId),
    studentId: normalizeLegacyStudentId(r.studentId),
  }));

// Auto-migration check
const DB_VERSION = 'v1.6-real-supabase-1054';
if (typeof window !== 'undefined' && localStorage.getItem('kiliko_db_version') !== DB_VERSION) {
  localStorage.clear();
  localStorage.setItem('kiliko_db_version', DB_VERSION);
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Supabase sync state
  const [dbStatus, setDbStatus] = useState<DbSyncStatus>('CONNECTING');
  const [dbMessage, setDbMessage] = useState<string>('Menghubungkan ke database Supabase...');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [schoolSettings, setSchoolSettings] = useState<SchoolSetting[]>([]);
  const [supabaseCounts, setSupabaseCounts] = useState<{
    siswa: number;
    guru: number;
    kelas: number;
  } | null>(null);

  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('kiliko_auth') === 'true';
  });
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [currentUser, setCurrentUser] = useState<User>(() => {
    const saved = localStorage.getItem('kiliko_current_user');
    return saved ? JSON.parse(saved) : INITIAL_USERS[0];
  });

  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [classes, setClasses] = useState<ClassRoom[]>(getNormalizedFallbackClasses);
  const [subjects, setSubjects] = useState<Subject[]>(INITIAL_SUBJECTS);

  const [assignments, setAssignments] = useState<Assignment[]>(() => {
    const saved = localStorage.getItem('kiliko_assignments');
    return saved ? JSON.parse(saved) : getNormalizedFallbackAssignments();
  });

  const [submissions, setSubmissions] = useState<Submission[]>(() => {
    const saved = localStorage.getItem('kiliko_submissions');
    return saved ? JSON.parse(saved) : getNormalizedFallbackSubmissions();
  });

  const [gradebook, setGradebook] = useState<GradebookEntry[]>(() => {
    const saved = localStorage.getItem('kiliko_gradebook');
    return saved ? JSON.parse(saved) : getNormalizedFallbackGradebook();
  });

  const [attendance, setAttendance] = useState<AttendanceRecord[]>(() => {
    const saved = localStorage.getItem('kiliko_attendance');
    return saved ? JSON.parse(saved) : getNormalizedFallbackAttendance();
  });

  const [botAlerts, setBotAlerts] = useState<BotAttendanceAlert[]>(() => {
    const saved = localStorage.getItem('kiliko_bot_alerts');
    if (saved) return JSON.parse(saved);
    return evaluateDailyAttendance(getNormalizedFallbackAttendance(), []);
  });

  const [waLogs, setWaLogs] = useState<WhatsAppLog[]>(() => {
    const saved = localStorage.getItem('kiliko_wa_logs');
    return saved ? JSON.parse(saved) : INITIAL_WA_LOGS;
  });

  // Persist effects
  useEffect(() => {
    localStorage.setItem('kiliko_current_user', JSON.stringify(currentUser));
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('kiliko_auth', isAuthenticated ? 'true' : 'false');
  }, [isAuthenticated]);

  useEffect(() => {
    localStorage.setItem('kiliko_assignments', JSON.stringify(assignments));
  }, [assignments]);

  useEffect(() => {
    localStorage.setItem('kiliko_submissions', JSON.stringify(submissions));
  }, [submissions]);

  useEffect(() => {
    localStorage.setItem('kiliko_gradebook', JSON.stringify(gradebook));
  }, [gradebook]);

  useEffect(() => {
    localStorage.setItem('kiliko_attendance', JSON.stringify(attendance));
  }, [attendance]);

  useEffect(() => {
    localStorage.setItem('kiliko_bot_alerts', JSON.stringify(botAlerts));
  }, [botAlerts]);

  useEffect(() => {
    localStorage.setItem('kiliko_wa_logs', JSON.stringify(waLogs));
  }, [waLogs]);

  // ============ SUPABASE CLOUD SYNC ============
  const syncWithSupabase = useCallback(async () => {
    setDbStatus('CONNECTING');
    setDbMessage('Mengambil data 1.054 siswa, guru, dan kelas dari Supabase...');

    try {
      const realData = await fetchRealSchoolDataFromSupabase();

      const fallbackStaffRoles = INITIAL_USERS.filter(
        (u) => u.role !== 'SISWA' && !realData.guruUsers.some((g) => g.role === u.role)
      );

      const mergedUsers =
        realData.siswaUsers.length > 0 || realData.guruUsers.length > 0
          ? [...realData.siswaUsers, ...realData.guruUsers, ...fallbackStaffRoles]
          : INITIAL_USERS;

      setUsers(mergedUsers);

      if (realData.classes.length > 0) {
        setClasses(realData.classes);
      }
      if (realData.subjects.length > 0) {
        setSubjects(realData.subjects);
      }
      if (realData.assignments.length > 0) {
        setAssignments(realData.assignments);
      }
      if (realData.submissions.length > 0) {
        setSubmissions(realData.submissions);
      }
      if (realData.gradebook.length > 0) {
        setGradebook(realData.gradebook);
      }

      setSchoolSettings(realData.settings);
      setSupabaseCounts({
        siswa: realData.totalSiswaCount,
        guru: realData.totalGuruCount,
        kelas: realData.totalKelasCount,
      });

      // Keep active authenticated user aligned with live Supabase user data
      setCurrentUser((prev) => {
        const match = mergedUsers.find(
          (u) =>
            u.id === prev.id ||
            (u.role === prev.role && u.name.trim().toLowerCase() === prev.name.trim().toLowerCase())
        );
        return match || prev;
      });

      setDbStatus('CONNECTED');
      setDbMessage(
        `Terhubung ke Supabase: ${realData.totalSiswaCount} Siswa, ${realData.totalGuruCount} Guru, ${realData.totalKelasCount} Kelas`
      );
      setLastSyncedAt(new Date().toISOString());
    } catch (err: any) {
      setDbStatus('ERROR');
      setDbMessage(err?.message || 'Gagal sinkronisasi ke Supabase');
    }
  }, []);

  useEffect(() => {
    void syncWithSupabase();
  }, [syncWithSupabase]);

  // ============ AUTH ============
  const login = (name: string, npsn: string) => {
    setLoginError(null);
    setIsLoggingIn(true);

    setTimeout(() => {
      // Quick role access for staff (special prefix)
      if (name.startsWith('__ROLE__')) {
        const role = name.replace('__ROLE__', '') as Role;
        const staffUser = users.find((u) => u.role === role);
        if (staffUser) {
          setCurrentUser(staffUser);
          setIsAuthenticated(true);
          setIsLoggingIn(false);
          return;
        }
      }

      // Validate NPSN
      if (npsn !== SCHOOL_NPSN) {
        setLoginError('NPSN tidak sesuai dengan data SMAN 1 Kandangan. Pastikan NPSN yang dimasukkan benar (20511959).');
        setIsLoggingIn(false);
        return;
      }

      // Find matching student in live Supabase 1,054 students (case-insensitive & trimmed)
      const cleanInputName = name.trim().toLowerCase();
      const matchedUser = users.find(
        (u) =>
          u.role === 'SISWA' &&
          u.name.trim().toLowerCase() === cleanInputName
      );

      if (matchedUser) {
        setCurrentUser(matchedUser);
        setIsAuthenticated(true);
        setLoginError(null);
      } else {
        setLoginError('Nama siswa tidak ditemukan dalam database SMAN 1 Kandangan (1.054 siswa). Pastikan ejaan nama lengkap sesuai.');
      }
      setIsLoggingIn(false);
    }, 500);
  };

  const logout = () => {
    setIsAuthenticated(false);
    setCurrentUser(users[0] || INITIAL_USERS[0]);
    setLoginError(null);
    localStorage.removeItem('kiliko_auth');
  };

  const switchRole = (role: Role) => {
    const target = users.find((u) => u.role === role) || users[0];
    setCurrentUser(target);
  };

  const sendWhatsAppMessage = (log: WhatsAppLog) => {
    setWaLogs((prev) => [log, ...prev]);
  };

  const createAssignment = (newAssignment: Omit<Assignment, 'id' | 'createdAt'>) => {
    const task: Assignment = {
      ...newAssignment,
      id: `TGS-${Date.now()}`,
      classId: normalizeClassId(newAssignment.classId),
      className: normalizeClassId(newAssignment.className || newAssignment.classId),
      createdAt: new Date().toISOString(),
    };
    setAssignments((prev) => [task, ...prev]);
    if (dbStatus === 'CONNECTED') {
      void persistAssignmentToSupabase(task);
    }
  };

  const submitAssignment = (
    assignmentId: string,
    payload: {
      photoAnswerUrl?: string;
      originalSizeMb?: number;
      compressedSizeKb?: number;
      textContent?: string;
      selectedAnswers?: Record<string, string>;
      attachmentUrls?: string[];
      groupId?: string;
      groupName?: string;
      groupMembers?: string[];
    }
  ) => {
    const assignment = assignments.find((a) => a.id === assignmentId);
    if (!assignment) return;

    let initialScore: number | undefined = undefined;
    let initialFeedback: string | undefined = undefined;
    let gradedById: string | undefined = undefined;
    let status: Submission['status'] = 'DIKUMPULKAN';

    // Auto-Grade Pilihan Ganda
    if (assignment.type === 'PILIHAN_GANDA' && payload.selectedAnswers) {
      initialScore = calculateQuizScore(assignment, payload.selectedAnswers);
      initialFeedback = `Nilai otomatis terhitung oleh Bot: ${initialScore}/100`;
      gradedById = 'bot-auto-grader';
      status = 'DINILAI';
    }

    const subId = `SUB-${assignmentId}-${currentUser.id}`;
    const newSubmission: Submission = {
      id: subId,
      assignmentId,
      studentId: currentUser.id,
      studentName: currentUser.name,
      studentNis: currentUser.identifierNumber,
      status,
      submittedAt: new Date().toISOString(),
      photoAnswerUrl: payload.photoAnswerUrl,
      originalSizeMb: payload.originalSizeMb,
      compressedSizeKb: payload.compressedSizeKb,
      textContent: payload.textContent,
      selectedAnswers: payload.selectedAnswers,
      attachmentUrls: payload.attachmentUrls,
      groupId: payload.groupId,
      groupName: payload.groupName,
      groupMembers: payload.groupMembers,
      score: initialScore,
      teacherFeedback: initialFeedback,
      gradedAt: initialScore !== undefined ? new Date().toISOString() : undefined,
      gradedById,
    };

    setSubmissions((prev) => {
      const idx = prev.findIndex((s) => s.assignmentId === assignmentId && s.studentId === currentUser.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = newSubmission;
        return copy;
      }
      return [newSubmission, ...prev];
    });

    if (dbStatus === 'CONNECTED') {
      void persistSubmissionToSupabase(newSubmission);
    }

    if (initialScore !== undefined) {
      const nextGradebook = syncSubmissionToGradebook(newSubmission, assignment, users, gradebook);
      setGradebook(nextGradebook);
      if (dbStatus === 'CONNECTED') {
        const syncedEntry = nextGradebook.find(
          (g) => g.assignmentId === assignment.id && g.studentId === newSubmission.studentId
        );
        if (syncedEntry) {
          void persistNilaiToSupabase(syncedEntry, newSubmission.id, currentUser.id);
        }
      }
    }
  };

  const gradeSubmission = (
    submissionId: string,
    score: number,
    feedback: string
  ) => {
    const existingSub = submissions.find((s) => s.id === submissionId);
    if (!existingSub) return;

    const updatedSub: Submission = {
      ...existingSub,
      score,
      teacherFeedback: feedback,
      status: 'DINILAI',
      gradedAt: new Date().toISOString(),
      gradedById: currentUser.id,
    };

    setSubmissions((prev) =>
      prev.map((s) => (s.id === submissionId ? updatedSub : s))
    );

    if (dbStatus === 'CONNECTED') {
      void persistSubmissionToSupabase(updatedSub);
    }

    const relatedAssignment = assignments.find((a) => a.id === updatedSub.assignmentId);
    if (relatedAssignment) {
      const nextGradebook = syncSubmissionToGradebook(updatedSub, relatedAssignment, users, gradebook);
      setGradebook(nextGradebook);
      if (dbStatus === 'CONNECTED') {
        const syncedEntry = nextGradebook.find(
          (g) => g.assignmentId === relatedAssignment.id && g.studentId === updatedSub.studentId
        );
        if (syncedEntry) {
          void persistNilaiToSupabase(syncedEntry, updatedSub.id, currentUser.id);
        }
      }
    }
  };

  const directGradeStudent = (
    assignmentId: string,
    studentId: string,
    score: number,
    feedback: string = 'Penilaian langsung oleh guru'
  ) => {
    const assignment = assignments.find((a) => a.id === assignmentId);
    const student = users.find((u) => u.id === studentId);
    if (!assignment || !student) return;

    const existingSub = submissions.find(
      (s) => s.assignmentId === assignmentId && s.studentId === studentId
    );
    let subToSync: Submission;

    if (existingSub) {
      subToSync = {
        ...existingSub,
        score,
        teacherFeedback: feedback,
        status: 'DINILAI',
        gradedAt: new Date().toISOString(),
        gradedById: currentUser.id,
      };
      setSubmissions((prev) =>
        prev.map((s) => (s.id === existingSub.id ? subToSync : s))
      );
    } else {
      subToSync = {
        id: `SUB-${assignmentId}-${studentId}`,
        assignmentId,
        studentId,
        studentName: student.name,
        studentNis: student.identifierNumber,
        status: 'DINILAI',
        submittedAt: new Date().toISOString(),
        score,
        teacherFeedback: feedback,
        gradedAt: new Date().toISOString(),
        gradedById: currentUser.id,
      };
      setSubmissions((prev) => [subToSync, ...prev]);
    }

    if (dbStatus === 'CONNECTED') {
      void persistSubmissionToSupabase(subToSync);
    }

    const nextGradebook = syncSubmissionToGradebook(subToSync, assignment, users, gradebook);
    setGradebook(nextGradebook);
    if (dbStatus === 'CONNECTED') {
      const syncedEntry = nextGradebook.find(
        (g) => g.assignmentId === assignment.id && g.studentId === subToSync.studentId
      );
      if (syncedEntry) {
        void persistNilaiToSupabase(syncedEntry, subToSync.id, currentUser.id);
      }
    }
  };

  const recordClassAttendance = (
    date: string,
    periodNumber: number,
    subjectId: string,
    records: { studentId: string; status: AttendanceStatus; reason?: string }[]
  ) => {
    const subject = subjects.find((s) => s.id === subjectId) || subjects[0];
    const newRecords: AttendanceRecord[] = records.map((r) => {
      const student = users.find((u) => u.id === r.studentId);
      return {
        id: `att-${date}-${periodNumber}-${subjectId}-${r.studentId}`,
        date,
        periodNumber,
        subjectId,
        subjectName: subject.name,
        classId: normalizeClassId(student?.classId),
        studentId: r.studentId,
        studentName: student?.name || 'Siswa',
        status: r.status,
        reason: r.reason,
        recordedByTeacherId: currentUser.id,
      };
    });

    const updatedAttendance = [...newRecords, ...attendance];
    setAttendance(updatedAttendance);

    // Bot evaluasi
    const evaluatedAlerts = evaluateDailyAttendance(updatedAttendance, botAlerts);
    const updatedAlerts = evaluatedAlerts.map((alert) => {
      if (alert.priority === 'MENDESAK' && !alert.waSentToParent) {
        const student = users.find((u) => u.id === alert.studentId);
        if (student) {
          const waMsg = createAbsenceWaNotification(alert, student);
          sendWhatsAppMessage(waMsg);
          return { ...alert, waSentToParent: true };
        }
      }
      return alert;
    });
    setBotAlerts(updatedAlerts);
  };

  const resolveBotAlert = (alertId: string, bkNotes: string) => {
    setBotAlerts((prev) =>
      prev.map((a) => {
        if (a.id === alertId) {
          return {
            ...a,
            followUpStatus: 'RESOLVED' as const,
            bkNotes,
            resolvedAt: new Date().toISOString(),
            resolvedByName: currentUser.name,
          };
        }
        return a;
      })
    );
  };

  // Safe local cache reset: never deletes the user's real siswa/guru/kelas data in Supabase
  const resetAllData = () => {
    localStorage.clear();
    localStorage.setItem('kiliko_db_version', DB_VERSION);
    const fallbackAtt = getNormalizedFallbackAttendance();
    setAssignments(getNormalizedFallbackAssignments());
    setSubmissions(getNormalizedFallbackSubmissions());
    setGradebook(getNormalizedFallbackGradebook());
    setAttendance(fallbackAtt);
    setBotAlerts(evaluateDailyAttendance(fallbackAtt, []));
    setWaLogs(INITIAL_WA_LOGS);
    setCurrentUser(users[0] || INITIAL_USERS[0]);
    setIsAuthenticated(false);
    void syncWithSupabase();
  };

  return (
    <AppContext.Provider
      value={{
        dbStatus,
        dbMessage,
        lastSyncedAt,
        schoolSettings,
        supabaseCounts,
        syncWithSupabase,
        isAuthenticated,
        loginError,
        isLoggingIn,
        login,
        logout,
        currentUser,
        switchRole,
        users,
        classes,
        subjects,
        assignments,
        submissions,
        gradebook,
        attendance,
        botAlerts,
        waLogs,
        createAssignment,
        submitAssignment,
        gradeSubmission,
        directGradeStudent,
        recordClassAttendance,
        resolveBotAlert,
        sendWhatsAppMessage,
        resetAllData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
