import React from 'react';
import {
  Settings,
  RotateCcw,
  Check,
  Database,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SUPABASE_URL } from '../../lib/supabase';

export const AdminDashboardView: React.FC = () => {
  const {
    users,
    classes,
    subjects,
    assignments,
    submissions,
    attendance,
    resetAllData,
    dbStatus,
    dbMessage,
    lastSyncedAt,
    schoolSettings,
    supabaseCounts,
    syncWithSupabase,
  } = useApp();

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
              <Settings className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">
              Pengelola Teknis Platform — Dasbor Admin (Argha)
            </h1>
          </div>
          <p className="text-xs text-slate-500">
            Sesuai PRD Poin 4: Memastikan sistem berjalan tanpa gangguan dan arsitektur database terjaga integritasnya.
          </p>
        </div>

        <button
          onClick={() => {
            if (confirm('Apakah Anda yakin ingin mereset seluruh database simulasi ke kondisi awal PRD?')) {
              resetAllData();
            }
          }}
          className="px-4 py-2 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Database Sandbox ke Default</span>
        </button>
      </div>

      {/* Supabase Cloud Database Connection Status */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                dbStatus === 'CONNECTED'
                  ? 'bg-emerald-50 text-emerald-600'
                  : dbStatus === 'ERROR'
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-sky-50 text-sky-600'
              }`}
            >
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-slate-900">
                  Koneksi Database Supabase (PostgreSQL)
                </h2>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    dbStatus === 'CONNECTED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : dbStatus === 'ERROR'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-sky-100 text-sky-800'
                  }`}
                >
                  {dbStatus === 'CONNECTED' ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <AlertTriangle className="w-3 h-3" />
                  )}
                  <span>
                    {dbStatus === 'CONNECTED'
                      ? 'Terhubung'
                      : dbStatus === 'ERROR'
                      ? 'Gagal Koneksi'
                      : 'Menghubungkan...'}
                  </span>
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">{dbMessage}</p>
              <p className="text-[11px] text-slate-400 font-mono mt-1">
                Endpoint: {SUPABASE_URL}
                {lastSyncedAt
                  ? ` · Sinkron terakhir: ${new Date(lastSyncedAt).toLocaleTimeString('id-ID')}`
                  : ''}
              </p>
            </div>
          </div>

          <button
            onClick={() => void syncWithSupabase()}
            disabled={dbStatus === 'CONNECTING'}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 self-start sm:self-center"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${dbStatus === 'CONNECTING' ? 'animate-spin' : ''}`} />
            <span>Sinkronkan Ulang Supabase</span>
          </button>
        </div>

        {supabaseCounts && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100 text-xs">
            <div className="bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/70 flex items-center justify-between">
              <span className="text-slate-500">Tabel siswa (Supabase)</span>
              <span className="font-extrabold text-slate-900">{supabaseCounts.siswa}</span>
            </div>
            <div className="bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/70 flex items-center justify-between">
              <span className="text-slate-500">Tabel guru (Supabase)</span>
              <span className="font-extrabold text-slate-900">{supabaseCounts.guru}</span>
            </div>
            <div className="bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/70 flex items-center justify-between">
              <span className="text-slate-500">Tabel kelas (Supabase)</span>
              <span className="font-extrabold text-slate-900">{supabaseCounts.kelas}</span>
            </div>
          </div>
        )}

        {schoolSettings.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {schoolSettings.map((s) => (
              <span
                key={s.kunci}
                className="text-[11px] bg-indigo-50 text-indigo-800 px-2.5 py-1 rounded-lg border border-indigo-200 font-medium"
              >
                {s.kunci}: <strong>{s.nilai}</strong>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* System Telemetry & Entity Counts */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Pengguna</span>
          <span className="text-xl font-black text-slate-800">{users.length}</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Kelas</span>
          <span className="text-xl font-black text-slate-800">{classes.length}</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Mata Pelajaran</span>
          <span className="text-xl font-black text-slate-800">{subjects.length}</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Tugas Dibuat</span>
          <span className="text-xl font-black text-slate-800">{assignments.length}</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Pengumpulan</span>
          <span className="text-xl font-black text-slate-800">{submissions.length}</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Log Absensi</span>
          <span className="text-xl font-black text-slate-800">{attendance.length}</span>
        </div>
      </div>

      {/* PRD Roadmap & Milestone Status */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
          Status Tahapan Pengembangan (PRD Poin 9)
        </h2>

        <div className="space-y-3">
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
            <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5" />
            </span>
            <div className="text-xs">
              <strong className="text-emerald-950 font-bold block">
                Tahap 1 (Inti): Fondasi Lengkap Telah Dibangun
              </strong>
              <p className="text-emerald-800 mt-0.5">
                Login per peran (Siswa, Guru, BK, TU, Kepsek, Admin), Buat Tugas (4 tipe), Unggah foto lembar jawaban fisik LKPD, Penilaian guru, Dasbor Tugasku, Absensi per jam pelajaran, serta Bot otomatis pendeteksi ketidakhadiran harian.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
            <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5" />
            </span>
            <div className="text-xs">
              <strong className="text-emerald-950 font-bold block">
                Tahap 2: Tugas Pilihan Ganda AI & Kolektif
              </strong>
              <p className="text-emerald-800 mt-0.5">
                Simulasi OCR AI dari foto buku, Aturan bisnis penguncian kunci jawaban sebelum publish, Auto-grade kuis instan, dan penyeragaman nilai pada tugas kelompok per folder.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
            <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5" />
            </span>
            <div className="text-xs">
              <strong className="text-emerald-950 font-bold block">
                Tahap 3: Surat Bebas Tugas Digital & TTE Kepala Sekolah
              </strong>
              <p className="text-emerald-800 mt-0.5">
                Pengecekan kelayakan otomatis seluruh tugas tenggat, template kop surat resmi cetak/PDF, QR Code verifikasi publik, serta enkripsi stempel TTE Kepala Sekolah.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
