import React, { useState, useEffect } from 'react';
import {
  X,
  Mail,
  Lock,
  User,
  Phone,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { supabase } from '../lib/supabase';

const MAX_OTP_ATTEMPTS = 5;
const OTP_EXPIRY_SECONDS = 300; // 5 minutes
const RESEND_COOLDOWN_SECONDS = 60; // 60 seconds

export default function AuthModal({ isOpen, initialMode = 'login', onClose }) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'signup' | 'verify_otp' | 'forgot' | 'reset_otp'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const [otpExpiresIn, setOtpExpiresIn] = useState(OTP_EXPIRY_SECONDS);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [attemptsLeft, setAttemptsLeft] = useState(MAX_OTP_ATTEMPTS);

  useEffect(() => {
    setMode(initialMode);
    setError('');
    setInfo('');
  }, [initialMode, isOpen]);

  useEffect(() => {
    if (mode !== 'verify_otp' && mode !== 'reset_otp') return;
    const timer = setInterval(() => {
      setOtpExpiresIn((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [mode]);

  if (!isOpen) return null;

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!supabase) {
      setError('Supabase is not configured. Check your .env file.');
      return;
    }
    setLoading(true);
    try {
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInErr) throw signInErr;
      onClose();
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!fullName.trim()) return setError('Full name is required.');
    if (!/^[6-9]\d{9}$/.test(phone.trim())) {
      return setError('Enter a valid 10-digit Indian mobile number.');
    }
    if (password.length < 6) {
      return setError('Password must be at least 6 characters.');
    }
    if (password !== confirmPassword) {
      return setError('Passwords do not match.');
    }

    setLoading(true);
    try {
      const { data, error: signUpErr } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
          },
        },
      });
      if (signUpErr) throw signUpErr;

      // If Supabase immediately returned a confirmed session (e.g. email confirm disabled on project)
      if (data?.session) {
        setInfo('Account created and verified!');
        onClose();
        return;
      }

      setOtp('');
      setOtpExpiresIn(OTP_EXPIRY_SECONDS);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setAttemptsLeft(MAX_OTP_ATTEMPTS);
      setMode('verify_otp');
      setInfo(
        `A 6-digit verification OTP has been sent to ${email.trim()}. Please enter it below within 5 minutes.`
      );
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySignupOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (otpExpiresIn <= 0) {
      return setError('OTP has expired (5 minutes limit). Please resend a new OTP.');
    }
    if (attemptsLeft <= 0) {
      return setError('Maximum verification attempts reached. Please resend a new OTP.');
    }
    if (otp.trim().length !== 6) {
      return setError('Please enter the 6-digit OTP sent to your email.');
    }

    setLoading(true);
    try {
      const { error: verifyErr } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otp.trim(),
        type: 'signup',
      });
      if (verifyErr) {
        setAttemptsLeft((prev) => Math.max(0, prev - 1));
        throw verifyErr;
      }
      setInfo('Email verified! Your FastDelivery account is now active.');
      setTimeout(() => onClose(), 800);
    } catch (err) {
      setError(err.message || 'Invalid OTP code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async (type) => {
    if (resendCooldown > 0) return;
    setError('');
    setLoading(true);
    try {
      if (type === 'signup') {
        const { error: resendErr } = await supabase.auth.resend({
          type: 'signup',
          email: email.trim(),
        });
        if (resendErr) throw resendErr;
      } else {
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim());
        if (resetErr) throw resetErr;
      }
      setOtpExpiresIn(OTP_EXPIRY_SECONDS);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setAttemptsLeft(MAX_OTP_ATTEMPTS);
      setInfo('A fresh OTP has been sent to your email.');
    } catch (err) {
      setError(err.message || 'Could not resend OTP right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!email.trim()) return setError('Enter your registered email address.');
    setLoading(true);
    try {
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim());
      if (resetErr) throw resetErr;
      setOtp('');
      setNewPassword('');
      setOtpExpiresIn(OTP_EXPIRY_SECONDS);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setAttemptsLeft(MAX_OTP_ATTEMPTS);
      setMode('reset_otp');
      setInfo(`Recovery OTP sent to ${email.trim()}. Enter the 6-digit code and your new password.`);
    } catch (err) {
      setError(err.message || 'Failed to send recovery OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyResetOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (otpExpiresIn <= 0) return setError('OTP expired. Please resend.');
    if (attemptsLeft <= 0) return setError('Max attempts reached. Please resend OTP.');
    if (otp.trim().length !== 6) return setError('Enter the 6-digit recovery OTP.');
    if (newPassword.length < 6) return setError('New password must be at least 6 characters.');

    setLoading(true);
    try {
      const { error: verifyErr } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otp.trim(),
        type: 'recovery',
      });
      if (verifyErr) {
        setAttemptsLeft((prev) => Math.max(0, prev - 1));
        throw verifyErr;
      }
      const { error: updateErr } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updateErr) throw updateErr;
      setInfo('Password updated successfully! You are now signed in.');
      setTimeout(() => onClose(), 900);
    } catch (err) {
      setError(err.message || 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="bg-[#0A2540] px-6 py-5 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-[#FF6B00]" />
            <div>
              <h3 className="text-lg font-extrabold">
                {mode === 'login' && 'Welcome Back'}
                {mode === 'signup' && 'Create FastDelivery Account'}
                {mode === 'verify_otp' && 'Verify Email OTP'}
                {mode === 'forgot' && 'Forgot Password'}
                {mode === 'reset_otp' && 'Reset Password via OTP'}
              </h3>
              <p className="text-xs text-slate-300">Aurangabad District Hyperlocal Delivery</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/10 text-slate-300 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 px-3.5 py-2.5 rounded-xl text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          {info && (
            <div className="flex items-start gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 px-3.5 py-2.5 rounded-xl text-xs">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{info}</span>
            </div>
          )}

          {/* LOGIN FORM */}
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/40"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/40"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setInfo('');
                    setMode('forgot');
                  }}
                  className="text-xs font-semibold text-[#FF6B00] hover:underline"
                >
                  Forgot Password?
                </button>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-[#FF6B00] hover:bg-[#E55A00] text-white font-bold text-sm shadow-md transition disabled:opacity-60"
              >
                {loading ? 'Signing In...' : 'Login to FastDelivery'}
              </button>
              <p className="text-center text-xs text-slate-500 pt-1">
                New to FastDelivery?{' '}
                <button
                  type="button"
                  onClick={() => setMode('signup')}
                  className="font-bold text-[#0A2540] hover:text-[#FF6B00]"
                >
                  Create an Account
                </button>
              </p>
            </form>
          )}

          {/* SIGNUP FORM */}
          {mode === 'signup' && (
            <form onSubmit={handleSignup} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Rahul Kumar"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/40"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Email Address (for OTP verification) *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rahul@example.com"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/40"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Mobile Number *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="10-digit mobile number"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/40"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 chars"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Confirm *
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/40"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-[#FF6B00] hover:bg-[#E55A00] text-white font-bold text-sm shadow-md transition disabled:opacity-60"
              >
                {loading ? 'Sending Verification OTP...' : 'Sign Up & Send Email OTP'}
              </button>
              <p className="text-center text-xs text-slate-500">
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="font-bold text-[#0A2540] hover:text-[#FF6B00]"
                >
                  Login here
                </button>
              </p>
            </form>
          )}

          {/* VERIFY SIGNUP OTP */}
          {mode === 'verify_otp' && (
            <form onSubmit={handleVerifySignupOtp} className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600 flex items-center justify-between">
                <span>OTP expires in:</span>
                <span className="font-bold text-[#0A2540]">{formatTimer(otpExpiresIn)}</span>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Enter 6-Digit Email OTP
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="w-full text-center tracking-[0.5em] text-xl font-extrabold py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                />
                <p className="text-[11px] text-slate-500 mt-1 text-right">
                  Attempts remaining: {attemptsLeft}
                </p>
              </div>
              <button
                type="submit"
                disabled={loading || otpExpiresIn <= 0 || attemptsLeft <= 0}
                className="w-full py-3 rounded-xl bg-[#0A2540] hover:bg-[#133B66] text-white font-bold text-sm shadow-md transition disabled:opacity-50"
              >
                {loading ? 'Verifying...' : 'Verify & Activate Account'}
              </button>
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => handleResendOtp('signup')}
                  disabled={resendCooldown > 0 || loading}
                  className="flex items-center gap-1 font-semibold text-[#FF6B00] disabled:text-slate-400"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend OTP'}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('signup')}
                  className="text-slate-500 hover:text-[#0A2540]"
                >
                  Change Email
                </button>
              </div>
            </form>
          )}

          {/* FORGOT PASSWORD */}
          {mode === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Registered Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/40"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-[#FF6B00] hover:bg-[#E55A00] text-white font-bold text-sm transition disabled:opacity-60"
              >
                {loading ? 'Sending Recovery OTP...' : 'Send Password Reset OTP'}
              </button>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full text-center text-xs font-semibold text-slate-500 hover:text-[#0A2540]"
              >
                Back to Login
              </button>
            </form>
          )}

          {/* RESET PASSWORD VIA OTP */}
          {mode === 'reset_otp' && (
            <form onSubmit={handleVerifyResetOtp} className="space-y-3.5">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600 flex items-center justify-between">
                <span>OTP expires in:</span>
                <span className="font-bold text-[#0A2540]">{formatTimer(otpExpiresIn)}</span>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  6-Digit Recovery OTP
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="w-full text-center tracking-[0.4em] text-lg font-extrabold py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/40"
                />
              </div>
              <button
                type="submit"
                disabled={loading || otpExpiresIn <= 0 || attemptsLeft <= 0}
                className="w-full py-3 rounded-xl bg-[#0A2540] hover:bg-[#133B66] text-white font-bold text-sm transition disabled:opacity-50"
              >
                {loading ? 'Updating Password...' : 'Verify OTP & Reset Password'}
              </button>
              <button
                type="button"
                onClick={() => handleResendOtp('recovery')}
                disabled={resendCooldown > 0 || loading}
                className="w-full text-center text-xs font-semibold text-[#FF6B00] disabled:text-slate-400"
              >
                {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend Recovery OTP'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
