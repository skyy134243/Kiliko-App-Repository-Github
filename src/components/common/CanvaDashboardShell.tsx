import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import {
  Bell,
  LogOut,
  Search,
  SlidersHorizontal,
  Mail,
  Building2,
  School,
  MapPin,
  Sparkles,
  Pin,
  X,
  CreditCard,
  ArrowRight,
  User as UserIcon,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FloatingBackdrop } from './FloatingBackdrop';

export interface TabItem {
  key: string;
  label: string;
  badge?: number | string;
}

export interface QuickCardItem {
  id: string;
  title: string;
  subtitle: string;
  tag?: string;
  statusBadge?: { label: string; color: string };
  icon?: React.ReactNode;
  onClick?: () => void;
}

interface CanvaDashboardShellProps {
  roleBadge: string;
  userName: string;
  userSubtitle: string;
  tabs: TabItem[];
  activeTab: string;
  onTabChange: (tabKey: string) => void;
  searchPlaceholder?: string;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  bestDealCard?: {
    title: string;
    subtitle: string;
    teacherOrMeta: string;
    actionLabel: string;
    statusBadge: { label: string; color: string };
    pdfText?: string;
    onClick?: () => void;
  };
  recommendations?: QuickCardItem[];
  children: React.ReactNode;
}

export const CanvaDashboardShell: React.FC<CanvaDashboardShellProps> = ({
  roleBadge,
  userName,
  userSubtitle,
  tabs,
  activeTab,
  onTabChange,
  searchPlaceholder = 'Cari...',
  searchQuery,
  onSearchChange,
  bestDealCard,
  recommendations,
  children,
}) => {
  const { currentUser, users, classes, logout, botAlerts, waLogs } = useApp();
  const [internalSearch, setInternalSearch] = useState('');
  const [showNotificationModal, setShowNotificationModal] = useState(false);

  const cardsContainerRef = useRef<HTMLDivElement>(null);
  const totalStudents = users.filter((u) => u.role === 'SISWA').length;

  useEffect(() => {
    if (cardsContainerRef.current) {
      const cards = cardsContainerRef.current.querySelectorAll('.canva-anim-card');
      if (cards.length > 0) {
        gsap.fromTo(
          cards,
          { opacity: 0, y: 16, scale: 0.98 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.4,
            stagger: 0.05,
            ease: 'power2.out',
          }
        );
      }
    }
  }, [activeTab]);

  const effectiveSearch = searchQuery !== undefined ? searchQuery : internalSearch;
  const handleSearch = (val: string) => {
    if (onSearchChange) onSearchChange(val);
    else setInternalSearch(val);
  };

  const allTabs = tabs.some((t) => t.key === 'akun')
    ? tabs
    : [...tabs, { key: 'akun', label: 'Akun' }];

  return (
    <div className="min-h-screen relative bg-[#07080D] text-zinc-100 pb-28 font-sans selection:bg-orange-500/30 selection:text-orange-100">
      <FloatingBackdrop />

      <div className="relative z-10 max-w-5xl mx-auto px-4 pt-6 md:px-8 md:pt-8 space-y-5">
        {/* ===== HEADER ===== */}
        <motion.header
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="flex items-center justify-between gap-3"
        >
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-400/30">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
                <span>{roleBadge}</span>
              </span>
              <span className="text-[11px] font-medium text-zinc-400 hidden sm:inline">
                Kiliko.App · {totalStudents.toLocaleString('id-ID')} Siswa · {classes.length} Kelas
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white leading-tight mt-1.5 tracking-tight">
              {userName}
            </h1>
            <p className="text-xs text-zinc-400 mt-0.5 font-medium">{userSubtitle}</p>
          </div>

          <div className="flex items-center gap-2.5">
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

            <motion.button
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={logout}
              className="w-10 h-10 rounded-full glass-floating flex items-center justify-center text-zinc-300 hover:text-rose-400 hover:border-rose-500/40 transition"
              title="Keluar Akun"
            >
              <LogOut className="w-4 h-4" />
            </motion.button>
          </div>
        </motion.header>

        {/* ===== DARK GLASS SEARCH BAR ===== */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="flex items-center gap-2.5"
        >
          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={effectiveSearch}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full pl-11 pr-4 py-3 rounded-full bg-zinc-900/85 border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-orange-500/70 focus:border-orange-500/40 transition"
            />
          </div>
          <motion.button
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => handleSearch('')}
            className="w-11 h-11 rounded-full glass-floating flex items-center justify-center text-zinc-300 hover:text-orange-400 transition shrink-0"
            title="Reset Filter"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </motion.button>
        </motion.div>

        {/* ===== TOP PILL NAVIGATION (WHITE ACTIVE + DARK GLASS) ===== */}
        <div className="overflow-x-auto pb-1 scrollbar-none">
          <div className="flex items-center gap-2 min-w-max">
            {allTabs.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <motion.button
                  key={tab.key}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => onTabChange(tab.key)}
                  className={`relative px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-white text-zinc-950 shadow-[0_8px_22px_rgba(255,255,255,0.2)]'
                      : 'bg-zinc-900/85 text-zinc-300 border border-white/10 hover:border-white/25 hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span
                      className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                        isActive
                          ? 'bg-orange-500 text-white'
                          : 'bg-orange-500/20 text-orange-300'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* ===== MAIN WORKSPACE ===== */}
        <div ref={cardsContainerRef}>
          <AnimatePresence mode="wait">
            {activeTab === 'akun' ? (
              <motion.div
                key="tab-akun"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="space-y-4 max-w-xl mx-auto"
              >
                <h2 className="text-lg font-black text-white">Profil &amp; Akun Pengguna</h2>
                <div className="glass-floating rounded-3xl p-6">
                  <div className="flex items-center gap-4 mb-5">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-orange-500 to-sky-500 flex items-center justify-center text-white text-2xl font-black shadow-lg">
                      {currentUser.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-base">{currentUser.name}</h3>
                      <p className="text-xs text-sky-400 font-semibold">{roleBadge}</p>
                      <p className="text-xs text-zinc-400 mt-0.5">SMAN 1 Kandangan</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {[
                      { label: 'Identitas / NIP / ID', value: currentUser.identifierNumber || '-', Icon: CreditCard },
                      { label: 'Email Kedinasan', value: currentUser.email || '-', Icon: Mail },
                      { label: 'Peran Sistem', value: roleBadge, Icon: Building2 },
                      {
                        label: 'Kelas Pengampu',
                        value:
                          currentUser.className ||
                          (currentUser.homeroomClassId ? 'X-1 (Wali Kelas)' : 'Semua Kelas'),
                        Icon: School,
                      },
                      { label: 'Sekolah Induk', value: 'SMAN 1 Kandangan (NPSN: 20511959)', Icon: MapPin },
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
                  onClick={logout}
                  className="w-full py-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 font-bold text-sm hover:bg-rose-500/25 transition flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Keluar dari Akun</span>
                </motion.button>
              </motion.div>
            ) : (
              <motion.div
                key={`tab-${activeTab}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="space-y-6"
              >
                {/* Hero Featured Orange Card */}
                {bestDealCard && (
                  <div>
                    <h2 className="text-sm font-extrabold text-zinc-300 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-orange-500" />
                      <span>Sorotan Utama</span>
                    </h2>
                    <motion.div
                      whileHover={{ y: -3, scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={bestDealCard.onClick}
                      className="canva-anim-card rounded-3xl p-5 sm:p-6 bg-gradient-to-br from-[#FF7A2F] via-[#FF6014] to-[#D94300] text-white border border-orange-300/30 shadow-[0_24px_55px_-12px_rgba(249,115,22,0.45)] cursor-pointer transition-shadow"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap mb-2">
                            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-black/25 text-white">
                              {bestDealCard.statusBadge.label}
                            </span>
                            <span className="text-[11px] text-orange-100 font-semibold">
                              {bestDealCard.teacherOrMeta}
                            </span>
                          </div>
                          <h3 className="text-lg sm:text-xl font-black text-white leading-snug">
                            {bestDealCard.title}
                          </h3>
                          <p className="text-xs text-orange-50/90 mt-1 leading-relaxed">
                            {bestDealCard.subtitle}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 self-end sm:self-center">
                          <span className="text-xs font-bold text-white/90 hidden sm:inline">
                            {bestDealCard.actionLabel}
                          </span>
                          <div className="w-11 h-11 rounded-full bg-white text-zinc-950 flex items-center justify-center shadow-lg shrink-0">
                            <ArrowRight className="w-5 h-5" />
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                )}

                {/* Quick Menu Cards (Alternating Obsidian / Crisp White / Blue) */}
                {recommendations && recommendations.length > 0 && (
                  <div>
                    <h2 className="text-sm font-extrabold text-zinc-300 uppercase tracking-wider mb-3">
                      Menu Cepat
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {recommendations.map((item, idx) => {
                        const isWhite = idx % 3 === 1;
                        const isBlue = idx % 3 === 2;
                        return (
                          <motion.div
                            key={item.id}
                            whileHover={{ y: -3, scale: 1.01 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={item.onClick}
                            className={`canva-anim-card rounded-3xl p-4 cursor-pointer transition-all flex flex-col justify-between ${
                              isWhite
                                ? 'bg-white text-zinc-950 shadow-[0_18px_40px_rgba(0,0,0,0.5)]'
                                : isBlue
                                ? 'bg-gradient-to-br from-[#0F1B33] to-[#080B14] border border-sky-400/30 text-white shadow-xl'
                                : 'glass-floating text-white'
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between mb-3">
                                <div
                                  className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                                    isWhite
                                      ? 'bg-sky-50 text-sky-600'
                                      : isBlue
                                      ? 'bg-sky-500/20 text-sky-300'
                                      : 'bg-orange-500/20 text-orange-400'
                                  }`}
                                >
                                  {item.icon || <Pin className="w-5 h-5" />}
                                </div>
                                {item.statusBadge && (
                                  <span
                                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${item.statusBadge.color}`}
                                  >
                                    {item.statusBadge.label}
                                  </span>
                                )}
                              </div>
                              <h4 className="text-sm font-black leading-tight mb-1">{item.title}</h4>
                              <p
                                className={`text-xs leading-snug ${
                                  isWhite ? 'text-zinc-500' : 'text-zinc-400'
                                }`}
                              >
                                {item.subtitle}
                              </p>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Crisp White High-Contrast Role Workspace Card */}
                <div className="bg-white/95 text-slate-800 rounded-3xl p-4 sm:p-6 shadow-[0_28px_70px_rgba(0,0,0,0.7)] border border-white/80">
                  {children}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ===== FLOATING REALISTIC GLASS BOTTOM DOCK ===== */}
      <nav
        aria-label="Navigasi Dasbor"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-lg"
      >
        <div className="glass-dock rounded-full p-1.5 flex items-center justify-between gap-1 overflow-x-auto scrollbar-none">
          {allTabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={`dock-${tab.key}`}
                onClick={() => onTabChange(tab.key)}
                className={`relative flex-1 min-w-max py-2 px-3 rounded-full text-[11px] sm:text-xs font-bold transition-colors flex items-center justify-center gap-1.5 ${
                  isActive ? 'text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="canvaDockPill"
                    className="absolute inset-0 bg-gradient-to-r from-[#FF7A2F] to-[#FF5500] rounded-full shadow-[0_6px_20px_rgba(249,115,22,0.5)]"
                    transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                  />
                )}
                {tab.key === 'akun' && <UserIcon className="w-3.5 h-3.5 relative z-10 shrink-0" />}
                <span className="relative z-10">{tab.label}</span>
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
                  <h3 className="font-bold text-white text-base">Notifikasi Kiliko.App</h3>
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
                    <span className="text-xs font-bold text-sky-300">Database Supabase Aktif</span>
                    <span className="text-[10px] text-sky-400">Live</span>
                  </div>
                  <p className="text-xs text-zinc-300">
                    SMAN 1 Kandangan terhubung dengan {totalStudents.toLocaleString('id-ID')} siswa dan{' '}
                    {classes.length} rombongan belajar.
                  </p>
                </div>

                {botAlerts && botAlerts.length > 0 && (
                  <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/25">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-rose-300">Alert Bot Absensi</span>
                      <span className="text-[10px] text-rose-400">Mendesak</span>
                    </div>
                    <p className="text-xs text-zinc-300">
                      Terdapat {botAlerts.filter((a) => a.priority === 'MENDESAK').length} peringatan siswa alpa/izin berlebih yang dipantau bot.
                    </p>
                  </div>
                )}

                {waLogs && waLogs.length > 0 && (
                  <div className="p-3.5 rounded-2xl bg-orange-500/10 border border-orange-400/25">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-orange-300">Notifikasi WA Gateway</span>
                      <span className="text-[10px] text-orange-400">{waLogs.length} Terkirim</span>
                    </div>
                    <p className="text-xs text-zinc-300">
                      Pesan WhatsApp otomatis berhasil disampaikan ke orang tua siswa.
                    </p>
                  </div>
                )}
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
