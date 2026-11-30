'use client';

import React, { useState } from 'react';
import { X, Mail, Lock, User, GraduationCap } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
}

interface AuthModalProps {
  isOpen: boolean;
  defaultMode?: 'signin' | 'signup';
  onClose: () => void;
  onSuccess: (user: UserAccount, isNewSignup: boolean) => void;
}

export default function AuthModal({
  isOpen,
  defaultMode = 'signup',
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>(defaultMode);
  const [prevDefault, setPrevDefault] = useState(defaultMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (defaultMode !== prevDefault) {
    setPrevDefault(defaultMode);
    setMode(defaultMode);
  }

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'signup') {
        const displayName = name.trim() || email.split('@').at(0) || 'Student';
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: displayName } },
        });

        if (signUpErr) throw signUpErr;
        if (!data.user) throw new Error('Could not create account.');

        onSuccess(
          {
            id: data.user.id,
            name: displayName,
            email: data.user.email || email.trim(),
          },
          true
        );
      } else {
        const { data, error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (signInErr) throw signInErr;
        if (!data.user) throw new Error('Invalid login credentials.');

        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', data.user.id)
          .single();

        onSuccess(
          {
            id: data.user.id,
            name:
              profile?.full_name ||
              data.user.user_metadata?.full_name ||
              email.split('@').at(0) ||
              'Student',
            email: data.user.email || email.trim(),
          },
          false
        );
      }

      setName('');
      setEmail('');
      setPassword('');
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
            <h2 className="font-extrabold text-base">
              {mode === 'signin' ? 'Sign in to GradeHub' : 'Create your Free GradeHub Account'}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError('');
            }}
            className={`py-2 rounded-lg transition ${
              mode === 'signin' ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`py-2 rounded-lg transition ${
              mode === 'signup' ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-medium">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'signup' && (
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                required
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-xl pl-10 pr-3 py-2.5"
              />
            </div>
          )}

          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="email"
              required
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-xl pl-10 pr-3 py-2.5"
            />
          </div>

          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password (min. 6 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-xl pl-10 pr-3 py-2.5"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-extrabold py-3 rounded-xl text-sm shadow-sm transition"
          >
            {loading
              ? 'Please wait...'
              : mode === 'signin'
              ? 'Sign In'
              : 'Create Free Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
