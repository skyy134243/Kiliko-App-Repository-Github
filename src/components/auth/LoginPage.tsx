import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import {
  BookOpen,
  ClipboardList,
  ShieldCheck,
  BarChart3,
  Landmark,
  Settings,
  Users,
  CheckCircle2,
  ArrowUpRight,
  Database,
  Sparkles,
  User as UserIcon,
  Building2,
  Eye,
  EyeOff,
  ArrowRight,
  X,
} from 'lucide-react';
import { FloatingBackdrop } from '../common/FloatingBackdrop';
import { useApp } from '../../context/AppContext';

interface LoginPageProps {
  onLogin: (name: string, npsn: string) => void;
  loginError: string | null;
  isLoading: boolean;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLogin, loginError, isLoading }) => {
  const { users, classes, dbStatus } = useApp();
  const [name, setName] = useState('');
  const [npsn, setNpsn] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);

  const studentCount = users.filter((u) => u.role === 'SISWA').length;

  // GSAP: Realistic ambient levitation on surrounding floating cards
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to('.float-card-a', {
        y: -14,
        rotation: -1.5,
        duration: 3.6,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
      gsap.to('.float-card-b', {
        y: 16,
        rotation: 1.5,
        duration: 4.1,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 0.4,
      });
      gsap.to('.float-card-c', {
        y: -12,
        x: 6,
        duration: 3.9,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 0.8,
      });
      gsap.to('.float-card-d', {
        y: 12,
        x: -6,
        duration: 4.4,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 1.1,
      });
    }, stageRef);

    return () => ctx.revert();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(name.trim(), npsn.trim());
  };

  return (
    <div
      ref={stageRef}
      className="min-h-screen relative overflow-hidden flex items-center justify-center p-4 sm:p-6 bg-[#07080D] text-zinc-100"
    >
      <FloatingBackdrop intense />

      {/* ===== FLOATING REALISTIC TELEMETRY WIDGETS (DESKTOP STAGE) ===== */}
      <div className="hidden lg:block fixed inset-0 pointer-events-none z-10 max-w-7xl mx-auto">
        {/* Top Left: Dark Obsidian Card with Electric Blue Accents */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="float-card-a absolute top-16 left-8 w-64 glass-floating rounded-3xl p-4"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-sky-500/15 text-sky-300 border border-sky-400/30">
              <Database className="w-3 h-3" />
              <span>{dbStatus === 'CONNECTED' ? 'Supabase Live' : 'Database Aktif'}</span>
            </span>
            <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping" />
          </div>
          <p className="text-2xl font-black text-white tracking-tight">
            {studentCount.toLocaleString('id-ID')} <span className="text-sm font-semibold text-zinc-400">Siswa</span>
          </p>
          <p className="text-xs text-zinc-400 mt-1">
            {classes.length} Rombel · Tingkat X, XI &amp; XII
          </p>
        </motion.div>

        {/* Top Right: Vibrant Orange Hero Card */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, delay: 0.3 }}
          className="float-card-b absolute top-20 right-10 w-64 rounded-3xl p-4 bg-gradient-to-br from-[#FF7A2F] via-[#FF6014] to-[#D94300] text-white border border-orange-300/30 shadow-[0_25px_55px_-10px_rgba(249,115,22,0.45)]"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/20 text-white">
              NPSN Resmi
            </span>
            <div className="w-7 h-7 rounded-full bg-white text-zinc-950 flex items-center justify-center shadow-md">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-black tracking-tight">SMAN 1 Kandangan</p>
          <p className="text-xs text-orange-100 mt-1 font-medium">
            NPSN 20511959 · Tahun Ajaran 2026/2027
          </p>
        </motion.div>

        {/* Bottom Left: Crisp White Accent Card (matching Image 1 white card contrast) */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.4 }}
          className="float-card-c absolute bottom-16 left-12 w-64 rounded-3xl p-4 bg-white text-zinc-950 shadow-[0_25px_55px_rgba(0,0,0,0.65)]"
        >
          <div className="flex items-center justify-between text-[10px] font-bold text-zinc-500 uppercase mb-2">
            <span>e-Rapor Merdeka</span>
            <span>Auto-Sync</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-black leading-snug">Surat Bebas Tugas Digital</p>
              <p className="text-[11px] text-sky-600 font-semibold mt-0.5">Verifikasi TTE QR Code</p>
            </div>
            <div className="w-9 h-9 rounded-full bg-orange-500 text-white flex items-center justify-center shrink-0 shadow-[0_8px_18px_rgba(249,115,22,0.4)]">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
        </motion.div>

        {/* Bottom Right: Dark Obsidian + Blue Card */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.45 }}
          className="float-card-d absolute bottom-20 right-12 w-64 glass-floating rounded-3xl p-4"
        >
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-8 h-8 rounded-2xl bg-sky-500/20 text-sky-400 flex items-center justify-center border border-sky-400/30">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-white">7 Peran Terintegrasi</p>
              <p className="text-[10px] text-zinc-400">Siswa, Guru, Wali Kelas, BK, TU</p>
            </div>
          </div>
          <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden mt-2">
            <div className="h-full w-4/5 bg-gradient-to-r from-sky-500 via-blue-400 to-orange-500 rounded-full" />
          </div>
        </motion.div>
      </div>

      {/* ===== MAIN CENTER LOGIN CARD ===== */}
      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-md z-20"
      >
        {/* Top Floating Status Pill (Visible on Mobile & Desktop) */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mx-auto w-fit mb-5 px-3.5 py-1.5 rounded-full glass-floating flex items-center gap-2 text-[11px] font-semibold"
        >
          <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
          <span className="text-white">{studentCount.toLocaleString('id-ID')} Siswa Terhubung</span>
          <span className="text-zinc-500">·</span>
          <span className="text-sky-400 font-bold">SMAN 1 Kandangan</span>
        </motion.div>

        {/* Brand Header */}
        <div className="text-center mb-6">
          <motion.div
            initial={{ scale: 0, rotate: -15 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', damping: 14, stiffness: 200, delay: 0.1 }}
            className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-gradient-to-br from-orange-500 via-orange-600 to-amber-500 shadow-[0_14px_35px_rgba(249,115,22,0.45)] mb-3.5 border border-orange-300/30"
          >
            <span className="text-3xl font-black text-white">K</span>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-3xl font-black text-white tracking-tight"
          >
            Kiliko<span className="text-orange-500">.</span>
            <span className="text-sky-400">App</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.28 }}
            className="text-xs text-zinc-400 mt-1 font-medium"
          >
            Platform Digital Tugas, Absensi &amp; Nilai Sekolah · 2026/2027
          </motion.p>
        </div>

        {/* Main Glass Floating Login Container */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="glass-floating rounded-3xl p-6 sm:p-8"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-extrabold text-white tracking-tight">Masuk Akun Siswa</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Gunakan Nama Lengkap dan NPSN Sekolah
              </p>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-400">
              <Sparkles className="w-5 h-5" />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Nama Lengkap */}
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Nama Lengkap Siswa
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <UserIcon className="w-4 h-4 text-zinc-500" />
                </div>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value.toUpperCase())}
                  placeholder="Contoh: ACHMAD RAFKI ZIDNA AYUBA"
                  className="w-full pl-10 pr-4 py-3 rounded-2xl border border-white/10 bg-zinc-950/80 text-sm font-medium text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-orange-500/80 focus:border-orange-500/50 transition"
                  required
                  autoComplete="name"
                />
              </div>
            </div>

            {/* NPSN */}
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                NPSN (Nomor Pokok Sekolah Nasional)
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Building2 className="w-4 h-4 text-zinc-500" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={npsn}
                  onChange={(e) => setNpsn(e.target.value.replace(/\D/g, ''))}
                  placeholder="Masukkan NPSN (20511959)"
                  maxLength={8}
                  className="w-full pl-10 pr-12 py-3 rounded-2xl border border-white/10 bg-zinc-950/80 text-sm font-medium text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-sky-500/80 focus:border-sky-500/50 transition"
                  required
                  inputMode="numeric"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-400 hover:text-white transition"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[11px] text-zinc-400 mt-1.5 ml-1">
                Kata sandi sekolah: <span className="text-sky-400 font-semibold">20511959</span>
              </p>
            </div>

            {/* Error Message */}
            <AnimatePresence>
              {loginError && (
                <motion.div
                  initial={{ opacity: 0, y: -8, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: 'auto' }}
                  exit={{ opacity: 0, y: -8, height: 0 }}
                  transition={{ duration: 0.25 }}
                  className="bg-rose-500/15 border border-rose-500/40 rounded-2xl p-3 flex items-start gap-2.5 overflow-hidden"
                >
                  <div className="w-5 h-5 rounded-full bg-rose-500/20 flex items-center justify-center flex-shrink-0 mt-0.5 text-rose-400">
                    <X className="w-3 h-3" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-rose-300">Akun tidak valid</p>
                    <p className="text-[11px] text-rose-200/90 mt-0.5">{loginError}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Primary CTA Button */}
            <motion.button
              type="submit"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              disabled={isLoading || !name || !npsn}
              className={`w-full py-3.5 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                isLoading || !name || !npsn
                  ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed border border-white/5'
                  : 'bg-gradient-to-r from-[#FF7A2F] via-[#FF6014] to-[#E64900] text-white shadow-[0_12px_30px_rgba(249,115,22,0.4)] hover:shadow-[0_14px_34px_rgba(249,115,22,0.55)] border border-orange-300/30'
              }`}
            >
              {isLoading ? (
                <span>Memverifikasi Akun...</span>
              ) : (
                <>
                  <span>Masuk ke Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </motion.button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/10" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-3 bg-[#11131B] text-zinc-400 font-medium rounded-full border border-white/10">
                atau masuk sebagai staf
              </span>
            </div>
          </div>

          {/* Quick Role Access */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { role: 'GURU', label: 'Guru', Icon: BookOpen, accent: 'group-hover:text-orange-400' },
              { role: 'WALI_KELAS', label: 'Wali Kelas', Icon: ClipboardList, accent: 'group-hover:text-sky-400' },
              { role: 'BK', label: 'Guru BK', Icon: ShieldCheck, accent: 'group-hover:text-orange-400' },
              { role: 'TU', label: 'TU', Icon: BarChart3, accent: 'group-hover:text-sky-400' },
              { role: 'KEPALA_SEKOLAH', label: 'Kepsek', Icon: Landmark, accent: 'group-hover:text-white' },
              { role: 'ADMIN', label: 'Admin', Icon: Settings, accent: 'group-hover:text-orange-400' },
            ].map((r) => (
              <motion.button
                key={r.role}
                type="button"
                whileHover={{ scale: 1.04, y: -2 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => onLogin(`__ROLE__${r.role}`, '')}
                className="flex flex-col items-center gap-1.5 py-2.5 px-2 rounded-2xl bg-zinc-950/70 hover:bg-zinc-900 border border-white/10 hover:border-orange-500/40 transition text-center group"
              >
                <r.Icon className={`w-4 h-4 text-zinc-400 transition-colors ${r.accent}`} />
                <span className="text-[10px] font-semibold text-zinc-300 group-hover:text-white">
                  {r.label}
                </span>
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* Footer */}
        <p className="text-center text-xs text-zinc-500 mt-6">
          Kiliko.App · SMAN 1 Kandangan · Disusun oleh Argha (Product Manager)
        </p>
      </motion.div>
    </div>
  );
};
