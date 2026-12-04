'use client';

import React from 'react';
import {
  GraduationCap,
  Check,
  Sparkles,
  TrendingUp,
  Calculator,
  Layers,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';

interface LandingPageProps {
  onOpenAuth: (defaultMode: 'signin' | 'signup') => void;
  onQuickDemo: () => void;
}

export default function LandingPage({ onOpenAuth, onQuickDemo }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-[#0D0E11] text-[#F5F5F7] flex flex-col">
      <header className="sticky top-0 z-30 bg-[#0D0E11]/85 backdrop-blur-md border-b border-[#8E929B]/15">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-12 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#E11D48] text-[#F5F5F7] flex items-center justify-center font-bold text-sm tracking-tight">
              G
            </div>
            <span className="font-semibold text-base tracking-tight">GradeHub</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenAuth('signin')}
              className="text-xs sm:text-sm font-medium text-[#8E929B] hover:text-[#F5F5F7] px-3 py-2 rounded-lg transition"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="bg-[#E11D48] hover:bg-[#be123c] text-[#F5F5F7] text-xs sm:text-sm font-semibold px-4 py-2 rounded-lg transition"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      <section className="max-w-[1440px] mx-auto px-6 lg:px-12 pt-14 pb-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#181A1F] border border-[#8E929B]/20 text-[#8E929B] text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5 text-[#E11D48]" />
            Precision Telemetry for Schoology, Canvas, Google Classroom &amp; Infinite Campus
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.08] text-[#F5F5F7]">
            Engineered clarity for your{' '}
            <span className="text-[#E11D48]">grades &amp; cumulative GPA.</span>
          </h1>

          <p className="text-base sm:text-lg text-[#8E929B] max-w-2xl mx-auto lg:mx-0 leading-relaxed">
            Sync every course automatically, simulate hypothetical exam scores in real time, and
            diagnose the exact assignments moving your GPA—designed with zero clutter.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="w-full sm:w-auto bg-[#E11D48] hover:bg-[#be123c] text-[#F5F5F7] font-semibold text-sm px-7 py-3.5 rounded-xl transition flex items-center justify-center gap-2"
            >
              Create Free Account
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onQuickDemo}
              className="w-full sm:w-auto bg-[#181A1F] hover:bg-[#20232a] text-[#F5F5F7] border border-[#8E929B]/20 font-medium text-sm px-6 py-3.5 rounded-xl transition"
            >
              Launch Live Cockpit
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-6 pt-3 text-xs font-medium text-[#8E929B]">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#E11D48]" /> 100% Free • All modules unlocked
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="w-4 h-4 text-[#E11D48]" /> Real-time cloud sync
            </span>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="bg-[#181A1F] rounded-2xl border border-[#8E929B]/15 p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#8E929B]/15 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0D0E11] border border-[#8E929B]/15 text-[#E11D48] flex items-center justify-center">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-widest text-[#8E929B]">
                    Cumulative Weighted GPA
                  </p>
                  <p className="text-2xl font-semibold tracking-tight text-[#F5F5F7]">4.17 GPA</p>
                </div>
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-lg bg-[#E11D48]/15 text-[#E11D48]">
                +0.29% to B+
              </span>
            </div>

            <div className="space-y-2.5">
              {[
                { name: 'AP Computer Science A', pct: '91.96%', grade: 'A-', gpa: '4.7' },
                { name: 'Algebra 2 / Trigonometry', pct: '86.71%', grade: 'B', gpa: '3.0' },
                { name: 'AP Physics 1', pct: '82.03%', grade: 'B-', gpa: '3.7' },
              ].map((c) => (
                <div
                  key={c.name}
                  className="p-3.5 rounded-xl bg-[#0D0E11] border border-[#8E929B]/15 flex items-center justify-between"
                >
                  <div>
                    <p className="font-medium text-sm text-[#F5F5F7]">{c.name}</p>
                    <p className="text-xs text-[#8E929B]">
                      {c.pct} • {c.gpa} Weighted
                    </p>
                  </div>
                  <span className="text-lg font-semibold text-[#F5F5F7]">{c.grade}</span>
                </div>
              ))}
            </div>

            <div className="p-3.5 rounded-xl bg-[#0D0E11] border border-[#E11D48]/30 text-xs text-[#8E929B]">
              <strong className="text-[#F5F5F7]">Final Exam Solver:</strong> Score{' '}
              <strong className="text-[#E11D48]">88.1%</strong> on your final to reach{' '}
              <strong className="text-[#F5F5F7]">B+ (87.0%)</strong>.
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-[#8E929B]/15 py-16">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-[#181A1F] border border-[#8E929B]/15 space-y-3">
            <Layers className="w-5 h-5 text-[#E11D48]" />
            <h3 className="font-semibold text-base text-[#F5F5F7]">Unified Portal Sync</h3>
            <p className="text-xs sm:text-sm text-[#8E929B] leading-relaxed">
              Synchronize Schoology, Canvas, Google Classroom, and Infinite Campus into a single
              command center.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#181A1F] border border-[#8E929B]/15 space-y-3">
            <Calculator className="w-5 h-5 text-[#E11D48]" />
            <h3 className="font-semibold text-base text-[#F5F5F7]">What-If &amp; Final Solvers</h3>
            <p className="text-xs sm:text-sm text-[#8E929B] leading-relaxed">
              Test hypothetical test scores with instant live delta previews and exact final exam
              targets.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#181A1F] border border-[#8E929B]/15 space-y-3">
            <TrendingUp className="w-5 h-5 text-[#E11D48]" />
            <h3 className="font-semibold text-base text-[#F5F5F7]">Grade Telemetry</h3>
            <p className="text-xs sm:text-sm text-[#8E929B] leading-relaxed">
              Visualize weighted category mastery, chronological trajectory, momentum, and grade
              drags.
            </p>
          </div>
        </div>
      </section>

      <footer className="mt-auto border-t border-[#8E929B]/15 py-6 text-center text-xs text-[#8E929B]">
        GradeHub • Precision Academic Telemetry
      </footer>
    </div>
  );
}
