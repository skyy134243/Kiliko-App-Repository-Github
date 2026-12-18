import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import {
  CheckCircle2,
  Inbox,
  Clock,
  ClipboardList,
  FileText,
  Search,
  GraduationCap,
  School,
  Mail,
  User as UserIcon,
  Bell,
  X,
  ArrowRight,
  Home,
  History,
  LogOut,
  SlidersHorizontal,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Assignment, Submission } from '../../types';
import { checkClearanceEligibility } from '../../services/clearanceService';
import { FloatingBackdrop } from '../common/FloatingBackdrop';

interface SiswaDashboardProps {
  onStartQuiz: (assignment: Assignment) => void;
  onSubmitTask: (assignment: Assignment) => void;
  onOpenClearance: () => void;
  onLogout: () => void;
}

type SiswaTab = 'tugas' | 'riwayat' | 'suratku' | 'akun';
type FilterPill = 'ALL' | 'TENGGAT' | 'PILIHAN_GANDA' | 'LKPD_ESAI';

export const SiswaDashboard: React.FC<SiswaDashboardProps> = ({
  onStartQuiz,
  onSubmitTask,
  onOpenClearance,
  onLogout,
}) => {
  const { currentUser, assignments, submissions } = useApp();
  const [activeTab, setActiveTab] = useState<SiswaTab>('tugas');
  const [activeFilter, setActiveFilter] = useState<FilterPill>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotificationModal, setShowNotificationModal] = useState(false);

  const cardsContainerRef = useRef<HTMLDivElement>(null);

  // GSAP: Smooth stagger entrance on tab or filter change
  useEffect(() => {
    if (cardsContainerRef.current) {
      const cards = cardsContainerRef.current.querySelectorAll('.siswa-anim-card');
      if (cards.length > 0) {
        gsap.fromTo(
          cards,
          { opacity: 0, y: 18, scale: 0.98 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.42,
            stagger: 0.06,
            ease: 'power2.out',
          }
        );
      }
    }
  }, [activeTab, activeFilter]);

  const myClassAssignments = assignments.filter(
    (a) => !currentUser.classId || a.classId === currentUser.classId
  );

  const getSub = (assignmentId: string): Submission | undefined => {
    return submissions.find(
      (s) => s.assignmentId === assignmentId && s.studentId === currentUser.id
    );
  };

  const clearanceStatus = checkClearanceEligibility(currentUser, assignments, submissions);

  const unfinishedTasks = myClassAssignments.filter((t) => {
    const sub = getSub(t.id);
    return !sub || sub.status === 'BELUM_DIKERJAKAN';
  });

  const completedTasks = myClassAssignments.filter((t) => {
    const sub = getSub(t.id);
    return sub && (sub.status === 'DINILAI' || sub.status === 'DIKUMPULKAN');
  });

  const applyFilters = (tasks: Assignment[]) => {
    let filtered = tasks;
    if (activeFilter === 'TENGGAT') {
      filtered = filtered.filter((t) => t.category === 'TENGGAT');
    } else if (activeFilter === 'PILIHAN_GANDA') {
      filtered = filtered.filter((t) => t.type === 'PILIHAN_GANDA');
    } else if (activeFilter === 'LKPD_ESAI') {
      filtered = filtered.filter((t) => t.type === 'LKPD_ESAI');
    }

    if (!searchQuery.trim()) return filtered;
    const q = searchQuery.toLowerCase();
    return filtered.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.subjectName.toLowerCase().includes(q) ||
        t.teacherName.toLowerCase().includes(q)
    );
  };

  const getStatusBadge = (task: Assignment) => {
    const sub = getSub(task.id);
    if (!sub || sub.status === 'BELUM_DIKERJAKAN') {
      return {
        label: 'Belum Tuntas',
        pillClass: 'bg-orange-500/20 text-orange-300 border-orange-400/30',
        lightPillClass: 'bg-orange-100 text-orange-700 border-orange-300',
      };
    }
    if (sub.status === 'DIKUMPULKAN') {
      return {
        label: 'Menunggu',
        pillClass: 'bg-sky-500/20 text-sky-300 border-sky-400/30',
        lightPillClass: 'bg-sky-100 text-sky-700 border-sky-300',
      };
    }
    if (sub.status === 'DINILAI') {
      return {
        label: 'Tuntas',
        pillClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
        lightPillClass: 'bg-emerald-100 text-emerald-700 border-emerald-300',
      };
    }
    return {
      label: 'Remedial',
      pillClass: 'bg-rose-500/20 text-rose-300 border-rose-400/30',
      lightPillClass: 'bg-rose-100 text-rose-700 border-rose-300',
    };
  };

  const dockItems: { key: SiswaTab; label: string; Icon: React.ElementType }[] = [
    { key: 'tugas', label: 'Tugas', Icon: Home },
    { key: 'riwayat', label: 'Riwayat', Icon: History },
    { key: 'suratku', label: 'Suratku', Icon: FileText },
    { key: 'akun', label: 'Akun', Icon: UserIcon },
  ];

  const filterPills: { key: FilterPill; label: string }[] = [
    { key: 'ALL', label: 'Semua Tugas' },
    { key: 'TENGGAT', label: 'Tenggat Wajib' },
    { key: 'PILIHAN_GANDA', label: 'Kuis PG' },
    { key: 'LKPD_ESAI', label: 'LKPD Foto' },
  ];

  const visibleUnfinished = applyFilters(unfinishedTasks);
  const firstName = currentUser.name.split(' ')[0] || 'Siswa';

  return (
    <div className="min-h-screen relative bg-[#07080D] text-zinc-100 pb-28 selection:bg-orange-500/30 selection:text-orange-100">
      <FloatingBackdrop />

      <div className="relative z-10 max-w-3xl mx-auto px-4 pt-6 md:px-6 md:pt-8 space-y-5">
        {/* ===== TOP BAR HEADER ===== */}
        <motion.header
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="flex items-center justify-between gap-3"
        >
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-400/30">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
                <span>Kelas {currentUser.className || '-'}</span>
              </span>
              <span className="text-[11px] text-zinc-400 font-medium hidden sm:inline">
                SMAN 1 Kandangan
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-1.5">
              Hello, <span className="text-orange-500">{firstName}!</span>
            </h1>
            <p className="text-xs text-zinc-400 font-medium truncate max-w-[230px] sm:max-w-md">
              {currentUser.name}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Notification Bell */}
            <motion.button
              whileHover={{ scale: 1.08, rotate: 6 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => setShowNotificationModal(true)}
              className="relative w-10 h-10 rounded-full glass-floating flex items-center justify-center text-zinc-200 hover:border-orange-500/50 transition"
              title="Notifikasi"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-orange-500 rounded-full ring-2 ring-[#0D0F17] animate-pulse" />
            </motion.button>

            {/* Profile Avatar (Hidden photo for Class XII per school policy) */}
            {currentUser.avatarUrl ? (
              <button
                onClick={() => setActiveTab('akun')}
                className="w-10 h-10 rounded-full p-0.5 bg-gradient-to-br from-orange-500 to-sky-500 shadow-lg"
                title="Akun Saya"
              >
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.name}
                  className="w-full h-full rounded-full object-cover"
                />
              </button>
            ) : (
              <button
                onClick={() => setActiveTab('akun')}
                className="w-10 h-10 rounded-full bg-gradient-to-br from-zinc-800 to-zinc-950 border border-white/15 flex items-center justify-center text-white text-sm font-black shadow-lg"
                title="Akun Saya"
              >
                {currentUser.name.charAt(0)}
              </button>
            )}

            {/* Logout */}
            <motion.button
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={onLogout}
              className="w-10 h-10 rounded-full glass-floating flex items-center justify-center text-zinc-300 hover:text-rose-400 hover:border-rose-500/40 transition"
              title="Keluar Akun"
            >
              <LogOut className="w-4 h-4" />
            </motion.button>
          </div>
        </motion.header>

        {/* ===== DARK GLASS SEARCH BAR ===== */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.06 }}
          className="flex items-center gap-2.5"
        >
          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari tugas, mata pelajaran, atau guru..."
              className="w-full pl-11 pr-4 py-3 rounded-full bg-zinc-900/85 border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-orange-500/70 focus:border-orange-500/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition"
            />
          </div>
          <motion.button
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => {
              setSearchQuery('');
              setActiveFilter('ALL');
            }}
            className="w-11 h-11 rounded-full glass-floating flex items-center justify-center text-zinc-300 hover:text-orange-400 transition shrink-0"
            title="Reset Pencarian & Filter"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </motion.button>
        </motion.div>

        {/* ===== FLOATING REALISTIC TELEMETRY WIDGET BAR ===== */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="glass-floating rounded-3xl p-3.5 grid grid-cols-3 gap-2.5"
        >
          <div className="bg-zinc-950/70 rounded-2xl p-2.5 border border-white/5">
            <span className="text-[10px] font-semibold text-zinc-400 block">Tugas Aktif</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-lg font-black text-white">{unfinishedTasks.length}</span>
              <span className="text-[10px] text-orange-400 font-bold">Menunggu</span>
            </div>
          </div>
          <div className="bg-zinc-950/70 rounded-2xl p-2.5 border border-white/5">
            <span className="text-[10px] font-semibold text-zinc-400 block">Selesai</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-lg font-black text-sky-400">{completedTasks.length}</span>
              <span className="text-[10px] text-zinc-400 font-medium">Tugas</span>
            </div>
          </div>
          <div
            onClick={() => setActiveTab('suratku')}
            className="bg-gradient-to-br from-sky-500/15 to-blue-600/10 rounded-2xl p-2.5 border border-sky-400/25 cursor-pointer hover:border-sky-400/50 transition"
          >
            <span className="text-[10px] font-semibold text-sky-300 block">Bebas Tugas</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-lg font-black text-white">
                {clearanceStatus.completedDeadlines}/{clearanceStatus.totalDeadlines}
              </span>
              <span className="text-[10px] text-sky-300 font-bold">Tenggat</span>
            </div>
          </div>
        </motion.div>

        {/* ===== FILTER PILLS (WHITE ACTIVE PILL + DARK GLASS INACTIVE) ===== */}
        {activeTab === 'tugas' && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {filterPills.map((pill) => {
              const isActive = activeFilter === pill.key;
              return (
                <button
                  key={pill.key}
                  onClick={() => setActiveFilter(pill.key)}
                  className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-white text-zinc-950 shadow-[0_8px_22px_rgba(255,255,255,0.2)]'
                      : 'bg-zinc-900/85 text-zinc-300 border border-white/10 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        )}

        {/* ===== MAIN TAB WORKSPACE ===== */}
        <div ref={cardsContainerRef}>
          <AnimatePresence mode="wait">
            {/* TAB: TUGAS */}
            {activeTab === 'tugas' && (
              <motion.div
                key="tab-tugas"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                {/* Hero Featured Orange Card (Image 1 & 2 Highlight Style) */}
                {visibleUnfinished.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-2.5">
                      <h2 className="text-sm font-extrabold text-zinc-200 uppercase tracking-wider flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-orange-500" />
                        <span>Prioritas Utama</span>
                      </h2>
                      <span className="text-[11px] font-semibold text-sky-400">
                        {visibleUnfinished.length} tugas tersedia
                      </span>
                    </div>

                    {(() => {
                      const featured = visibleUnfinished[0];
                      const badge = getStatusBadge(featured);
                      return (
                        <motion.div
                          whileHover={{ y: -4, scale: 1.01 }}
                          whileTap={{ scale: 0.99 }}
                          onClick={() =>
                            featured.type === 'PILIHAN_GANDA'
                              ? onStartQuiz(featured)
                              : onSubmitTask(featured)
                          }
                          className="siswa-anim-card rounded-3xl p-5 sm:p-6 bg-gradient-to-br from-[#FF7A2F] via-[#FF6014] to-[#D94300] text-white border border-orange-300/30 shadow-[0_24px_55px_-12px_rgba(249,115,22,0.5)] cursor-pointer transition-shadow"
                        >
                          {/* 3-Column Metadata Header */}
                          <div className="grid grid-cols-3 gap-2 text-[11px] pb-4 border-b border-white/20">
                            <div>
                              <span className="text-orange-100/80 block">Mapel</span>
                              <span className="font-bold text-white truncate block">
                                {featured.subjectName}
                              </span>
                            </div>
                            <div>
                              <span className="text-orange-100/80 block">Kategori</span>
                              <span className="font-bold text-white">{featured.category}</span>
                            </div>
                            <div>
                              <span className="text-orange-100/80 block">Batas Waktu</span>
                              <span className="font-bold text-white">
                                {new Date(featured.deadline).toLocaleDateString('id-ID', {
                                  day: 'numeric',
                                  month: 'short',
                                })}
                              </span>
                            </div>
                          </div>

                          {/* Card Body + White Circular Arrow CTA */}
                          <div className="flex items-end justify-between gap-4 pt-5">
                            <div className="flex-1 min-w-0">
                              <span className="inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-black/25 text-white mb-2">
                                {badge.label} · {featured.teacherName}
                              </span>
                              <h3 className="text-xl sm:text-2xl font-black leading-tight text-white">
                                {featured.title}
                              </h3>
                            </div>
                            <div className="w-12 h-12 rounded-full bg-white text-zinc-950 flex items-center justify-center shrink-0 shadow-[0_10px_25px_rgba(0,0,0,0.3)]">
                              <ArrowRight className="w-5 h-5" />
                            </div>
                          </div>
                        </motion.div>
                      );
                    })()}
                  </div>
                )}

                {/* Stacked Cards: Alternating Obsidian Black, Pure White, and Midnight Blue (Image 1 Rhythm) */}
                {visibleUnfinished.length > 1 && (
                  <div className="space-y-3.5 pt-1">
                    <h2 className="text-sm font-extrabold text-zinc-200 uppercase tracking-wider">
                      Daftar Tugas Berikutnya
                    </h2>

                    <div className="space-y-3.5">
                      {visibleUnfinished.slice(1).map((task, idx) => {
                        const badge = getStatusBadge(task);
                        const variant = idx % 3; // 0: Obsidian Black, 1: Pure White, 2: Deep Electric Blue

                        const cardStyles =
                          variant === 1
                            ? 'bg-white text-zinc-950 border border-white shadow-[0_20px_45px_rgba(0,0,0,0.55)]'
                            : variant === 2
                            ? 'bg-gradient-to-br from-[#0F1B33] via-[#0B1325] to-[#080B14] text-white border border-sky-400/30 shadow-[0_20px_45px_rgba(0,0,0,0.65)]'
                            : 'bg-gradient-to-br from-zinc-900 via-[#151722] to-black text-white border border-white/12 shadow-[0_20px_45px_rgba(0,0,0,0.7)]';

                        const metaLabelClass =
                          variant === 1 ? 'text-zinc-500' : variant === 2 ? 'text-sky-300/75' : 'text-zinc-400';

                        const dividerClass =
                          variant === 1 ? 'border-zinc-200' : variant === 2 ? 'border-sky-400/20' : 'border-white/10';

                        const ctaBtnClass =
                          variant === 2
                            ? 'bg-white text-zinc-950 shadow-lg'
                            : 'bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-[0_8px_22px_rgba(249,115,22,0.45)]';

                        return (
                          <motion.div
                            key={task.id}
                            whileHover={{ y: -3, scale: 1.01 }}
                            whileTap={{ scale: 0.985 }}
                            onClick={() =>
                              task.type === 'PILIHAN_GANDA' ? onStartQuiz(task) : onSubmitTask(task)
                            }
                            className={`siswa-anim-card rounded-3xl p-5 cursor-pointer transition-all ${cardStyles}`}
                          >
                            <div className={`grid grid-cols-3 gap-2 text-[11px] pb-3.5 border-b ${dividerClass}`}>
                              <div>
                                <span className={`${metaLabelClass} block`}>Mapel</span>
                                <span className="font-bold truncate block">{task.subjectName}</span>
                              </div>
                              <div>
                                <span className={`${metaLabelClass} block`}>Jenis</span>
                                <span className="font-bold truncate block">
                                  {task.type === 'PILIHAN_GANDA' ? 'Kuis PG' : 'LKPD / Foto'}
                                </span>
                              </div>
                              <div>
                                <span className={`${metaLabelClass} block`}>Deadline</span>
                                <span className="font-bold">
                                  {new Date(task.deadline).toLocaleDateString('id-ID', {
                                    day: 'numeric',
                                    month: 'short',
                                  })}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-end justify-between gap-4 pt-4">
                              <div className="flex-1 min-w-0">
                                <span
                                  className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border mb-2 ${
                                    variant === 1 ? badge.lightPillClass : badge.pillClass
                                  }`}
                                >
                                  {badge.label} · {task.teacherName}
                                </span>
                                <h3 className="text-lg font-black leading-snug">{task.title}</h3>
                              </div>
                              <div
                                className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${ctaBtnClass}`}
                              >
                                <ArrowRight className="w-5 h-5" />
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {visibleUnfinished.length === 0 && (
                  <div className="glass-floating rounded-3xl p-10 text-center">
                    <div className="w-16 h-16 rounded-2xl bg-sky-500/15 border border-sky-400/30 text-sky-400 flex items-center justify-center mx-auto mb-4">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <h3 className="text-base font-bold text-white">Semua tugas sudah tuntas!</h3>
                    <p className="text-xs text-zinc-400 mt-1">
                      Tidak ada tugas menunggu untuk kelas {currentUser.className}.
                    </p>
                  </div>
                )}

                {/* Quick All Class Tasks Overview */}
                {applyFilters(myClassAssignments).length > 0 && (
                  <div className="pt-2">
                    <h2 className="text-sm font-extrabold text-zinc-200 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4 text-sky-400" />
                      <span>Ringkasan Semua Tugas Kelas</span>
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {applyFilters(myClassAssignments).map((task) => {
                        const sub = getSub(task.id);
                        const badge = getStatusBadge(task);
                        return (
                          <motion.div
                            key={`summary-${task.id}`}
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() =>
                              task.type === 'PILIHAN_GANDA' ? onStartQuiz(task) : onSubmitTask(task)
                            }
                            className="siswa-anim-card glass-floating rounded-2xl p-4 cursor-pointer hover:border-orange-500/40 transition"
                          >
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider">
                                {task.subjectName}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.pillClass}`}
                              >
                                {badge.label}
                              </span>
                            </div>
                            <h3 className="text-sm font-bold text-white mb-1">{task.title}</h3>
                            <p className="text-xs text-zinc-400 italic">{task.teacherName}</p>
                            <div className="flex items-center justify-between mt-3 pt-2 border-t border-white/10">
                              <span className="text-[10px] text-zinc-400">
                                Batas:{' '}
                                {new Date(task.deadline).toLocaleDateString('id-ID', {
                                  day: 'numeric',
                                  month: 'short',
                                })}
                              </span>
                              {sub && sub.score !== undefined && (
                                <span className="text-xs font-black text-orange-400">
                                  {sub.score}/100
                                </span>
                              )}
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* TAB: RIWAYAT TUGAS */}
            {activeTab === 'riwayat' && (
              <motion.div
                key="tab-riwayat"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                <h2 className="text-lg font-black text-white">Riwayat Tugas</h2>
                {completedTasks.length === 0 ? (
                  <div className="glass-floating rounded-3xl text-center py-12 px-6">
                    <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-white/10 text-zinc-400 flex items-center justify-center mx-auto mb-4">
                      <Inbox className="w-8 h-8" />
                    </div>
                    <h3 className="text-base font-bold text-white">Belum ada riwayat</h3>
                    <p className="text-xs text-zinc-400 mt-1">
                      Tugas yang sudah dikumpulkan atau dinilai akan muncul di sini.
                    </p>
                  </div>
                ) : (
                  applyFilters(completedTasks).map((task) => {
                    const sub = getSub(task.id)!;
                    const badge = getStatusBadge(task);
                    return (
                      <motion.div
                        key={task.id}
                        whileHover={{ y: -2 }}
                        className="siswa-anim-card glass-floating rounded-3xl p-5"
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div>
                            <h3 className="text-sm font-bold text-white">{task.title}</h3>
                            <p className="text-xs text-zinc-400">
                              {task.subjectName} · {task.teacherName}
                            </p>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2.5 py-1 rounded-full border flex-shrink-0 ${badge.pillClass}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                        {sub.score !== undefined && (
                          <div className="bg-emerald-500/10 rounded-2xl p-3 mt-2 border border-emerald-400/25">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-emerald-300">Nilai Akhir</span>
                              <span className="text-lg font-black text-white">{sub.score}/100</span>
                            </div>
                            {sub.teacherFeedback && (
                              <p className="text-[11px] text-emerald-200 italic mt-1.5 bg-black/30 p-2 rounded-xl">
                                "{sub.teacherFeedback}"
                              </p>
                            )}
                          </div>
                        )}
                        {sub.status === 'DIKUMPULKAN' && (
                          <div className="bg-sky-500/10 rounded-2xl p-2.5 mt-2 border border-sky-400/25 flex items-center gap-2">
                            <Clock className="w-4 h-4 text-sky-400" />
                            <span className="text-xs text-sky-200 font-medium">
                              Menunggu pemeriksaan guru
                            </span>
                          </div>
                        )}
                        <p className="text-[10px] text-zinc-500 mt-3">
                          Dikumpulkan:{' '}
                          {new Date(sub.submittedAt || '').toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </motion.div>
                    );
                  })
                )}
              </motion.div>
            )}

            {/* TAB: SURATKU */}
            {activeTab === 'suratku' && (
              <motion.div
                key="tab-suratku"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                <h2 className="text-lg font-black text-white">Surat Bebas Tugas Digital</h2>
                <div
                  className={`p-6 rounded-3xl border shadow-2xl ${
                    clearanceStatus.isEligible
                      ? 'bg-gradient-to-br from-[#0F1B33] via-[#0B1325] to-black border-sky-400/35'
                      : 'glass-floating border-orange-500/35'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                        clearanceStatus.isEligible
                          ? 'bg-sky-500/20 text-sky-400 border border-sky-400/30'
                          : 'bg-orange-500/20 text-orange-400 border border-orange-400/30'
                      }`}
                    >
                      {clearanceStatus.isEligible ? (
                        <CheckCircle2 className="w-6 h-6" />
                      ) : (
                        <ClipboardList className="w-6 h-6" />
                      )}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-base text-white">
                        {clearanceStatus.isEligible
                          ? 'Selamat! Anda berhak mendapatkan Surat Bebas Tugas'
                          : 'Surat Bebas Tugas belum bisa diterbitkan'}
                      </h3>
                      <p className="text-xs text-zinc-300 mt-1 leading-relaxed">
                        {clearanceStatus.isEligible
                          ? 'Semua tugas tenggat telah diselesaikan. Anda dapat mengunduh surat bebas tugas digital.'
                          : `Masih ada ${clearanceStatus.pendingDeadlines.length} tugas tenggat wajib yang belum selesai.`}
                      </p>
                      <div className="flex items-center gap-4 mt-4 bg-black/40 p-3 rounded-2xl border border-white/10 w-fit">
                        <div className="text-center px-2">
                          <span className="text-xl font-black text-sky-400">
                            {clearanceStatus.completedDeadlines}
                          </span>
                          <p className="text-[10px] text-zinc-400">Tuntas</p>
                        </div>
                        <span className="text-xl font-black text-zinc-600">/</span>
                        <div className="text-center px-2">
                          <span className="text-xl font-black text-white">
                            {clearanceStatus.totalDeadlines}
                          </span>
                          <p className="text-[10px] text-zinc-400">Total Tenggat</p>
                        </div>
                      </div>
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={onOpenClearance}
                        className={`mt-5 w-full py-3 rounded-2xl font-bold text-xs shadow-lg transition flex items-center justify-center gap-2 ${
                          clearanceStatus.isEligible
                            ? 'bg-white text-zinc-950 hover:bg-zinc-100'
                            : 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-[0_10px_25px_rgba(249,115,22,0.4)]'
                        }`}
                      >
                        <FileText className="w-4 h-4" />
                        <span>
                          {clearanceStatus.isEligible
                            ? 'Unduh Surat Bebas Tugas'
                            : 'Cek Status Penjajakan'}
                        </span>
                      </motion.button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* TAB: AKUN KU */}
            {activeTab === 'akun' && (
              <motion.div
                key="tab-akun"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                <h2 className="text-lg font-black text-white">Profil Akun</h2>
                <div className="glass-floating rounded-3xl p-5">
                  <div className="flex items-center gap-4 mb-5">
                    {currentUser.avatarUrl ? (
                      <img
                        src={currentUser.avatarUrl}
                        alt={currentUser.name}
                        className="w-16 h-16 rounded-full object-cover ring-2 ring-orange-500/70"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-orange-500 to-sky-500 flex items-center justify-center text-white text-2xl font-black shadow-lg">
                        {currentUser.name.charAt(0)}
                      </div>
                    )}
                    <div>
                      <h3 className="font-bold text-white">{currentUser.name}</h3>
                      <p className="text-xs text-sky-400 font-semibold">
                        Kelas {currentUser.className}
                      </p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        NISN: {currentUser.identifierNumber || '-'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {[
                      { label: 'Status', value: 'Siswa Aktif (Supabase)', Icon: GraduationCap },
                      { label: 'Kelas', value: currentUser.className || '-', Icon: School },
                      { label: 'Email', value: currentUser.email, Icon: Mail },
                      { label: 'Sekolah', value: 'SMAN 1 Kandangan (NPSN 20511959)', Icon: UserIcon },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="flex items-center justify-between py-2.5 border-b border-white/10 last:border-0"
                      >
                        <div className="flex items-center gap-2.5">
                          <item.Icon className="w-4 h-4 text-orange-400" />
                          <span className="text-xs text-zinc-400">{item.label}</span>
                        </div>
                        <span className="text-xs font-semibold text-white text-right max-w-[55%] truncate">
                          {item.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onLogout}
                  className="w-full py-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 font-bold text-sm hover:bg-rose-500/25 transition flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Keluar Akun</span>
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ===== FLOATING REALISTIC GLASS BOTTOM DOCK (IMAGE 2 STYLE) ===== */}
      <nav
        aria-label="Navigasi Siswa"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md"
      >
        <div className="glass-dock rounded-full p-1.5 flex items-center justify-between gap-1">
          {dockItems.map((item) => {
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setActiveTab(item.key)}
                className={`relative flex-1 py-2.5 px-3 rounded-full text-xs font-bold transition-colors flex items-center justify-center gap-1.5 ${
                  isActive ? 'text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeSiswaDockPill"
                    className="absolute inset-0 bg-gradient-to-r from-[#FF7A2F] to-[#FF5500] rounded-full shadow-[0_6px_20px_rgba(249,115,22,0.5)]"
                    transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                  />
                )}
                <item.Icon className="w-4 h-4 relative z-10 shrink-0" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ===== NOTIFICATION MODAL ===== */}
      <AnimatePresence>
        {showNotificationModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowNotificationModal(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className="relative w-full max-w-md glass-floating rounded-3xl p-6 z-10"
            >
              <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center">
                    <Bell className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-white text-base">Notifikasi Siswa</h3>
                </div>
                <button
                  onClick={() => setShowNotificationModal(false)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-zinc-300 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                <div className="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-400/25">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-sky-300">Tugas Baru Diberikan</span>
                    <span className="text-[10px] text-sky-400">Terbaru</span>
                  </div>
                  <p className="text-xs text-zinc-300">
                    Guru mapel telah mengunggah LKPD dan kuis baru untuk kelas Anda. Segera periksa tab Tugas!
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-orange-500/10 border border-orange-400/25">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-orange-300">Surat Bebas Tugas</span>
                    <span className="text-[10px] text-orange-400">Digital</span>
                  </div>
                  <p className="text-xs text-zinc-300">
                    {clearanceStatus.isEligible
                      ? 'Selamat! Seluruh tugas tenggat Anda telah tuntas. Surat bebas tugas sudah dapat diunduh.'
                      : `Selesaikan ${clearanceStatus.pendingDeadlines.length} tugas tenggat lagi untuk membuka surat bebas tugas digital.`}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowNotificationModal(false)}
                className="mt-5 w-full py-2.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold text-xs shadow-lg transition"
              >
                Tutup Notifikasi
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
