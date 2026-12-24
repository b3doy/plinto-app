import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  updateProfile,
} from 'firebase/auth';
import { ArrowRight, KeyRound, Mail, UserCheck, WifiOff, X } from 'lucide-react';
import { auth, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import {
  fetchClientPortalByCodeAndPin,
  type ClientPortalPayload,
} from '../lib/firestoreSync';
import type { Project } from '../types';

interface AuthGateViewProps {
  demoProject: Project;
  onAuthenticatedConsultant: () => void;
  onEnterDemoMode: () => void;
  onClientPortalAccess: (portal: ClientPortalPayload | null, enteredCode: string) => void;
  onClose?: () => void;
}

export const AuthGateView: React.FC<AuthGateViewProps> = ({
  demoProject,
  onAuthenticatedConsultant,
  onEnterDemoMode,
  onClientPortalAccess,
  onClose,
}) => {
  const [mode, setMode] = useState<'consultant' | 'client'>('consultant');
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');

  // Consultant auth fields
  const [studioName, setStudioName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Client PIN fields
  const [projectCode, setProjectCode] = useState(demoProject.code);
  const [accessPin, setAccessPin] = useState(demoProject.accessPin ?? '482910');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    if (!auth || !googleProvider) {
      setErrorMsg('Konfigurasi Firebase belum aktif. Gunakan Mode Demo / Offline.');
      return;
    }
    setErrorMsg(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onAuthenticatedConsultant();
    } catch (err) {
      const code = (err as { code?: string }).code ?? '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('Jendela login Google ditutup sebelum selesai.');
      } else if (code === 'auth/popup-blocked') {
        await signInWithRedirect(auth, googleProvider);
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMsg('Domain ini belum diizinkan di Firebase Console (auth/unauthorized-domain).');
      } else if (code === 'auth/operation-not-allowed') {
        setErrorMsg('Login Google belum diaktifkan di Firebase Console (auth/operation-not-allowed).');
      } else {
        setErrorMsg(
          code
            ? `Gagal masuk dengan Google (${code}).`
            : 'Gagal masuk dengan Google. Periksa konfigurasi Firebase Console.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) {
      setErrorMsg('Konfigurasi Firebase belum aktif. Gunakan Mode Demo / Offline.');
      return;
    }
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      if (authTab === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        onAuthenticatedConsultant();
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (studioName.trim()) {
          await updateProfile(cred.user, { displayName: studioName.trim() });
        }
        try {
          await sendEmailVerification(cred.user);
          setInfoMsg('Akun studio dibuat. Silakan cek email Anda untuk verifikasi sebelum sinkronisasi cloud.');
        } catch {
          setInfoMsg('Akun studio berhasil dibuat.');
        }
        onAuthenticatedConsultant();
      }
    } catch (err) {
      const code = (err as { code?: string }).code ?? '';
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        setErrorMsg('Email atau kata sandi tidak sesuai.');
      } else if (code === 'auth/email-already-in-use') {
        setErrorMsg('Email sudah terdaftar. Silakan pindah ke tab Masuk.');
      } else if (code === 'auth/weak-password') {
        setErrorMsg('Kata sandi minimal 6 karakter.');
      } else if (code === 'auth/operation-not-allowed') {
        setErrorMsg('Provider Email/Password belum diaktifkan di Firebase Console. Anda bisa masuk dengan Google Sign-In.');
      } else {
        setErrorMsg('Gagal memproses autentikasi. Periksa koneksi atau gunakan Mode Demo.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClientAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    const cleanCode = projectCode.trim().toUpperCase();
    const cleanPin = accessPin.trim();

    try {
      if (isFirebaseConfigured) {
        try {
          const portal = await fetchClientPortalByCodeAndPin(cleanCode, cleanPin);
          if (portal) {
            onClientPortalAccess(portal, cleanCode);
            return;
          }
        } catch {
          // Fall through to local demo project PIN check when offline or unpublished
        }
      }

      // Local / Demo PIN verification
      if (
        cleanCode === demoProject.code.toUpperCase() &&
        cleanPin === (demoProject.accessPin ?? '482910')
      ) {
        onClientPortalAccess(null, cleanCode);
        return;
      }

      setErrorMsg('Kode Proyek atau PIN tidak ditemukan. Periksa kembali dari konsultan Anda.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#F6F7F8] flex flex-col">
      <div className="mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 py-8 sm:py-12 flex flex-col justify-center">
        {onClose && (
          <div className="flex justify-end mb-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 min-h-[38px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-xs font-medium text-[#14171A] hover:bg-[#F6F7F8]"
            >
              <X className="w-3.5 h-3.5" />
              <span>Kembali</span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-[#E3E6E9] bg-white overflow-hidden">
          {/* Left Architectural Brand Column */}
          <div className="lg:col-span-5 bg-[#1B4332] text-white p-7 sm:p-10 flex flex-col justify-between gap-8">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-md bg-white/15 shrink-0">
                  <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" aria-hidden="true">
                    <path d="M4 19h16v2H4v-2z" fill="currentColor" />
                    <path
                      d="M6 4h7.5a4.5 4.5 0 0 1 0 9H9v4H6V4zm3 3v3h4.5a1.5 1.5 0 0 0 0-3H9z"
                      fill="currentColor"
                    />
                  </svg>
                </div>
                <span className="font-display text-2xl font-bold tracking-tight">Plinto</span>
              </div>

              <h1 className="mt-8 font-display text-2xl sm:text-3xl font-bold leading-tight text-balance">
                Ruang kerja tenang untuk konsultan arsitek.
              </h1>
              <p className="mt-3 text-sm text-white/80 leading-relaxed">
                Kelola tahapan desain, kuota revisi, RAB, termin invoice, dan inspeksi lapangan offline dalam satu platform terisolasi per studio.
              </p>
            </div>

            <div className="space-y-3 pt-6 border-t border-white/15 text-xs text-white/80">
              <p>Isolasi data multi-konsultan berdasarkan studioId (Firebase Auth & Firestore Rules).</p>
              <p>Tetap berfungsi penuh saat kunjungan proyek tanpa sinyal melalui IndexedDB lokal.</p>
            </div>
          </div>

          {/* Right Form Column */}
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-6">
            <div>
              {/* Primary Role Switcher */}
              <div className="inline-flex items-center gap-1 rounded-lg bg-[#E9ECEF] p-1 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    setMode('consultant');
                    setErrorMsg(null);
                  }}
                  className={`flex-1 sm:flex-none flex items-center justify-center gap-2 min-h-[38px] rounded-md px-4 text-xs font-medium transition-colors whitespace-nowrap ${
                    mode === 'consultant'
                      ? 'bg-white text-[#14171A] shadow-xs'
                      : 'text-[#5A626A] hover:text-[#14171A]'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Konsultan Studio</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('client');
                    setErrorMsg(null);
                  }}
                  className={`flex-1 sm:flex-none flex items-center justify-center gap-2 min-h-[38px] rounded-md px-4 text-xs font-medium transition-colors whitespace-nowrap ${
                    mode === 'client'
                      ? 'bg-white text-[#14171A] shadow-xs'
                      : 'text-[#5A626A] hover:text-[#14171A]'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Akses Klien (PIN)</span>
                </button>
              </div>

              {!isFirebaseConfigured && (
                <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                  <WifiOff className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Kredensial Firebase belum diisi. Aplikasi berjalan aman dalam <strong>Mode Demo / Offline (Dexie.js)</strong>.
                  </span>
                </div>
              )}

              {errorMsg && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900">
                  {errorMsg}
                </div>
              )}

              {infoMsg && (
                <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
                  {infoMsg}
                </div>
              )}

              {/* CONSULTANT LOGIN / REGISTER */}
              {mode === 'consultant' && (
                <div className="mt-6 space-y-5">
                  <div className="flex items-center gap-6 border-b border-[#E3E6E9]">
                    <button
                      type="button"
                      onClick={() => setAuthTab('login')}
                      className={`pb-2.5 text-sm font-medium border-b-2 transition-colors ${
                        authTab === 'login'
                          ? 'border-[#1B4332] text-[#1B4332]'
                          : 'border-transparent text-[#5A626A] hover:text-[#14171A]'
                      }`}
                    >
                      Masuk
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthTab('register')}
                      className={`pb-2.5 text-sm font-medium border-b-2 transition-colors ${
                        authTab === 'register'
                          ? 'border-[#1B4332] text-[#1B4332]'
                          : 'border-transparent text-[#5A626A] hover:text-[#14171A]'
                      }`}
                    >
                      Daftar Studio Baru
                    </button>
                  </div>

                  {/* Google Sign-In */}
                  <button
                    type="button"
                    disabled={loading || !isFirebaseConfigured}
                    onClick={handleGoogleSignIn}
                    className="w-full flex items-center justify-center gap-2.5 min-h-[44px] rounded-lg border border-[#E3E6E9] bg-white px-4 text-sm font-medium text-[#14171A] hover:bg-[#F6F7F8] transition-colors disabled:opacity-50"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    <span>Lanjutkan dengan Google</span>
                  </button>

                  <div className="flex items-center gap-3 text-[11px] text-[#8A929A]">
                    <span className="h-px flex-1 bg-[#E3E6E9]" />
                    <span>atau gunakan email</span>
                    <span className="h-px flex-1 bg-[#E3E6E9]" />
                  </div>

                  <form onSubmit={handleEmailAuth} className="space-y-3.5">
                    {authTab === 'register' && (
                      <div>
                        <label htmlFor="auth-studio" className="block text-xs font-medium text-[#14171A] mb-1">
                          Nama Studio Arsitektur
                        </label>
                        <input
                          id="auth-studio"
                          type="text"
                          required
                          placeholder="Contoh: Studio Ruang Karya"
                          value={studioName}
                          onChange={(e) => setStudioName(e.target.value)}
                          className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-sm focus:border-[#1B4332] focus:outline-none"
                        />
                      </div>
                    )}

                    <div>
                      <label htmlFor="auth-email" className="block text-xs font-medium text-[#14171A] mb-1">
                        Email Konsultan
                      </label>
                      <input
                        id="auth-email"
                        type="email"
                        required
                        placeholder="arsitek@studioanda.id"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-sm focus:border-[#1B4332] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="auth-pass" className="block text-xs font-medium text-[#14171A] mb-1">
                        Kata Sandi
                      </label>
                      <input
                        id="auth-pass"
                        type="password"
                        required
                        minLength={6}
                        placeholder="Minimal 6 karakter"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-sm focus:border-[#1B4332] focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading || !isFirebaseConfigured}
                      className="w-full flex items-center justify-center gap-2 min-h-[44px] rounded-lg bg-[#1B4332] px-4 text-sm font-medium text-white hover:bg-[#143225] transition-colors disabled:opacity-50"
                    >
                      <Mail className="w-4 h-4 shrink-0" />
                      <span>
                        {loading
                          ? 'Memproses...'
                          : authTab === 'login'
                          ? 'Masuk ke Workspace Studio'
                          : 'Buat Akun Studio'}
                      </span>
                    </button>
                  </form>
                </div>
              )}

              {/* CLIENT PIN ACCESS */}
              {mode === 'client' && (
                <form onSubmit={handleClientAccess} className="mt-6 space-y-4">
                  <div>
                    <h2 className="text-lg font-semibold text-[#14171A]">
                      Akses Portal Klien
                    </h2>
                    <p className="mt-1 text-xs text-[#5A626A] leading-relaxed">
                      Masukkan Kode Proyek dan PIN 6 digit yang diberikan konsultan arsitek Anda untuk melihat progres dan menyetujui tahap desain.
                    </p>
                  </div>

                  <div>
                    <label htmlFor="pin-code" className="block text-xs font-medium text-[#14171A] mb-1">
                      Kode Proyek
                    </label>
                    <input
                      id="pin-code"
                      type="text"
                      required
                      placeholder="PLT-2026-014"
                      value={projectCode}
                      onChange={(e) => setProjectCode(e.target.value.toUpperCase())}
                      className="w-full min-h-[44px] rounded-lg border border-[#E3E6E9] bg-white px-3 font-mono text-sm uppercase tracking-wider focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="pin-secret" className="block text-xs font-medium text-[#14171A] mb-1">
                      PIN Akses Proyek
                    </label>
                    <input
                      id="pin-secret"
                      type="text"
                      inputMode="numeric"
                      required
                      placeholder="482910"
                      value={accessPin}
                      onChange={(e) => setAccessPin(e.target.value)}
                      className="w-full min-h-[44px] rounded-lg border border-[#E3E6E9] bg-white px-3 font-mono text-sm tracking-[0.2em] focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>

                  <p className="text-[11px] text-[#5A626A] font-mono">
                    Contoh demo: {demoProject.code} · PIN {demoProject.accessPin ?? '482910'}
                  </p>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 min-h-[44px] rounded-lg bg-[#1B4332] px-4 text-sm font-medium text-white hover:bg-[#143225] transition-colors disabled:opacity-50"
                  >
                    <span>{loading ? 'Memverifikasi...' : 'Buka Portal Klien'}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                </form>
              )}
            </div>

            {/* Offline / Demo fallback CTA */}
            <div className="pt-5 border-t border-[#E3E6E9] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <span className="text-[#5A626A]">Ingin mencoba cepat tanpa akun?</span>
              <button
                type="button"
                onClick={onEnterDemoMode}
                className="font-semibold text-[#1B4332] hover:underline underline-offset-2 text-left sm:text-right whitespace-nowrap"
              >
                Lanjutkan Mode Demo / Offline (Dexie.js)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
