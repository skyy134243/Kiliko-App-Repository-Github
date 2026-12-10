import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  User,
  Role,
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
  SupabaseSnapshot,
  checkSchemaAndCount,
  fetchAllFromSupabase,
  seedInitialDataToSupabase,
  resetSupabaseToDefaults,
  persistAssignment,
  persistSubmission,
  persistGradebookEntries,
  persistAttendanceRecords,
  persistBotAlerts,
  persistWaLog,
} from '../services/supabaseDb';

// NPSN SMAN 1 Kandangan
const SCHOOL_NPSN = '20511959';

interface AppContextType {
  // Database Sync
  dbStatus: DbSyncStatus;
  dbMessage: string;
  lastSyncedAt: string | null;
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
  classes: typeof INITIAL_CLASSES;
  subjects: typeof INITIAL_SUBJECTS;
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

const buildDefaultSnapshot = (): SupabaseSnapshot => ({
  users: INITIAL_USERS,
  classes: INITIAL_CLASSES,
  subjects: INITIAL_SUBJECTS,
  assignments: INITIAL_ASSIGNMENTS,
  submissions: INITIAL_SUBMISSIONS,
  gradebook: INITIAL_GRADEBOOK,
  attendance: INITIAL_ATTENDANCE,
  botAlerts: evaluateDailyAttendance(INITIAL_ATTENDANCE, []),
  waLogs: INITIAL_WA_LOGS,
});

// Auto-migration check
const DB_VERSION = 'v1.5-supabase-sync';
if (typeof window !== 'undefined' && localStorage.getItem('kiliko_db_version') !== DB_VERSION) {
  localStorage.clear();
  localStorage.setItem('kiliko_db_version', DB_VERSION);
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Supabase sync state
  const [dbStatus, setDbStatus] = useState<DbSyncStatus>('CONNECTING');
  const [dbMessage, setDbMessage] = useState<string>('Menghubungkan ke Supabase...');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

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
  const [classes, setClasses] = useState(INITIAL_CLASSES);
  const [subjects, setSubjects] = useState(INITIAL_SUBJECTS);

  const [assignments, setAssignments] = useState<Assignment[]>(() => {
    const saved = localStorage.getItem('kiliko_assignments');
    return saved ? JSON.parse(saved) : INITIAL_ASSIGNMENTS;
  });

  const [submissions, setSubmissions] = useState<Submission[]>(() => {
    const saved = localStorage.getItem('kiliko_submissions');
    return saved ? JSON.parse(saved) : INITIAL_SUBMISSIONS;
  });

  const [gradebook, setGradebook] = useState<GradebookEntry[]>(() => {
    const saved = localStorage.getItem('kiliko_gradebook');
    return saved ? JSON.parse(saved) : INITIAL_GRADEBOOK;
  });

  const [attendance, setAttendance] = useState<AttendanceRecord[]>(() => {
    const saved = localStorage.getItem('kiliko_attendance');
    return saved ? JSON.parse(saved) : INITIAL_ATTENDANCE;
  });

  const [botAlerts, setBotAlerts] = useState<BotAttendanceAlert[]>(() => {
    const saved = localStorage.getItem('kiliko_bot_alerts');
    if (saved) return JSON.parse(saved);
    return evaluateDailyAttendance(INITIAL_ATTENDANCE, []);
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
    setDbMessage('Menghubungkan ke database Supabase...');

    try {
      const check = await checkSchemaAndCount();

      if (check.status === 'SCHEMA_MISSING') {
        setDbStatus('SCHEMA_MISSING');
        setDbMessage(check.message);
        return;
      }

      if (check.status === 'ERROR') {
        setDbStatus('ERROR');
        setDbMessage(check.message);
        return;
      }

      if (check.status === 'NEEDS_SEED') {
        setDbMessage('Mengisi data awal sekolah ke Supabase (704 siswa & master data)...');
        const defaults = buildDefaultSnapshot();
        await seedInitialDataToSupabase(defaults);
        setUsers(defaults.users);
        setClasses(defaults.classes);
        setSubjects(defaults.subjects);
        setAssignments(defaults.assignments);
        setSubmissions(defaults.submissions);
        setGradebook(defaults.gradebook);
        setAttendance(defaults.attendance);
        setBotAlerts(defaults.botAlerts);
        setWaLogs(defaults.waLogs);
        setDbStatus('CONNECTED');
        setDbMessage(`Terhubung ke Supabase (${defaults.users.length} akun tersinkron)`);
        setLastSyncedAt(new Date().toISOString());
        return;
      }

      const snap = await fetchAllFromSupabase();
      if (snap.users.length > 0) setUsers(snap.users);
      if (snap.classes.length > 0) setClasses(snap.classes);
      if (snap.subjects.length > 0) setSubjects(snap.subjects);
      setAssignments(snap.assignments);
      setSubmissions(snap.submissions);
      setGradebook(snap.gradebook);
      setAttendance(snap.attendance);
      setBotAlerts(snap.botAlerts);
      setWaLogs(snap.waLogs);

      setDbStatus('CONNECTED');
      setDbMessage(`Terhubung ke Supabase (${snap.users.length} akun aktif)`);
      setLastSyncedAt(new Date().toISOString());
    } catch (err: any) {
      setDbStatus('ERROR');
      setDbMessage(err?.message || 'Gagal sinkronisasi ke Supabase');
    }
  }, []);

  useEffect(() => {
    syncWithSupabase();
  }, [syncWithSupabase]);

  // ============ AUTH ============
  const login = (name: string, npsn: string) => {
    setLoginError(null);
    setIsLoggingIn(true);

    // Simulate network delay for UX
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

      // Find matching student by name (case-insensitive & trimmed)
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
        setLoginError('Nama siswa tidak ditemukan dalam data sekolah. Pastikan nama lengkap sudah sesuai dengan ejaan di buku induk.');
      }
      setIsLoggingIn(false);
    }, 600);
  };

  const logout = () => {
    setIsAuthenticated(false);
    setCurrentUser(INITIAL_USERS[0]);
    setLoginError(null);
    localStorage.removeItem('kiliko_auth');
  };

  const switchRole = (role: Role) => {
    const target = users.find((u) => u.role === role) || users[0];
    setCurrentUser(target);
  };

  const sendWhatsAppMessage = (log: WhatsAppLog) => {
    setWaLogs((prev) => [log, ...prev]);
    if (dbStatus === 'CONNECTED') {
      void persistWaLog(log);
    }
  };

  const createAssignment = (newAssignment: Omit<Assignment, 'id' | 'createdAt'>) => {
    const task: Assignment = {
      ...newAssignment,
      id: `task-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setAssignments((prev) => [task, ...prev]);
    if (dbStatus === 'CONNECTED') {
      void persistAssignment(task);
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

    const subId = `sub-${assignmentId}-${currentUser.id}`;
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
      void persistSubmission(newSubmission);
    }

    if (initialScore !== undefined) {
      const nextGradebook = syncSubmissionToGradebook(newSubmission, assignment, users, gradebook);
      setGradebook(nextGradebook);
      if (dbStatus === 'CONNECTED') {
        const syncedEntries = nextGradebook.filter((g) => g.assignmentId === assignment.id);
        void persistGradebookEntries(syncedEntries);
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
      void persistSubmission(updatedSub);
    }

    const relatedAssignment = assignments.find((a) => a.id === updatedSub.assignmentId);
    if (relatedAssignment) {
      const nextGradebook = syncSubmissionToGradebook(updatedSub, relatedAssignment, users, gradebook);
      setGradebook(nextGradebook);
      if (dbStatus === 'CONNECTED') {
        const syncedEntries = nextGradebook.filter((g) => g.assignmentId === relatedAssignment.id);
        void persistGradebookEntries(syncedEntries);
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
        id: `sub-${assignmentId}-${studentId}`,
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
      void persistSubmission(subToSync);
    }

    const nextGradebook = syncSubmissionToGradebook(subToSync, assignment, users, gradebook);
    setGradebook(nextGradebook);
    if (dbStatus === 'CONNECTED') {
      const syncedEntries = nextGradebook.filter((g) => g.assignmentId === assignment.id);
      void persistGradebookEntries(syncedEntries);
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
        classId: student?.classId || 'cls-x-1',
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

    if (dbStatus === 'CONNECTED') {
      void persistAttendanceRecords(newRecords);
      void persistBotAlerts(updatedAlerts);
    }
  };

  const resolveBotAlert = (alertId: string, bkNotes: string) => {
    const nextAlerts: BotAttendanceAlert[] = botAlerts.map((a) => {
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
    });
    setBotAlerts(nextAlerts);

    if (dbStatus === 'CONNECTED') {
      const changed = nextAlerts.filter((a) => a.id === alertId);
      void persistBotAlerts(changed);
    }
  };

  const resetAllData = () => {
    localStorage.clear();
    localStorage.setItem('kiliko_db_version', DB_VERSION);
    const defaults = buildDefaultSnapshot();
    setUsers(defaults.users);
    setClasses(defaults.classes);
    setSubjects(defaults.subjects);
    setAssignments(defaults.assignments);
    setSubmissions(defaults.submissions);
    setGradebook(defaults.gradebook);
    setAttendance(defaults.attendance);
    setBotAlerts(defaults.botAlerts);
    setWaLogs(defaults.waLogs);
    setCurrentUser(defaults.users[0]);
    setIsAuthenticated(false);

    if (dbStatus === 'CONNECTED') {
      void resetSupabaseToDefaults(defaults).then(() => {
        setLastSyncedAt(new Date().toISOString());
      });
    }
  };

  return (
    <AppContext.Provider
      value={{
        dbStatus,
        dbMessage,
        lastSyncedAt,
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
