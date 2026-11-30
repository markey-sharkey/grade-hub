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
    <div className="min-h-screen bg-[#faf9f6] text-slate-900 flex flex-col">
      <header className="sticky top-0 z-30 bg-[#faf9f6]/90 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center font-extrabold text-lg shadow-sm">
              G
            </div>
            <span className="font-extrabold text-xl tracking-tight">GradeHub</span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => onOpenAuth('signin')}
              className="text-xs sm:text-sm font-bold text-slate-700 hover:text-teal-700 px-3 py-2 rounded-xl transition"
            >
              I Already Have an Account
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-extrabold px-4 sm:px-5 py-2.5 rounded-xl shadow-sm transition"
            >
              Get Started Free
            </button>
          </div>
        </div>
      </header>

      <section className="max-w-7xl mx-auto px-4 sm:px-8 pt-10 pb-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5 text-teal-600" />
            100% Free • Works with Schoology, Canvas, Google Classroom, Infinite Campus &amp; more
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] text-slate-900">
            The smarter, stress-free way to track your{' '}
            <span className="text-teal-600">grades &amp; GPA.</span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
            Sync every class in one click, test &ldquo;What-If&rdquo; scores before finals, and spot
            the exact assignments moving your GPA—built by students for middle school, high school,
            and college.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="w-full sm:w-auto bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-sm sm:text-base px-7 py-4 rounded-2xl shadow-md hover:shadow-lg transition flex items-center justify-center gap-2"
            >
              Create Free Account
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onQuickDemo}
              className="w-full sm:w-auto bg-white hover:bg-slate-50 text-slate-800 border-2 border-slate-200 font-bold text-sm sm:text-base px-6 py-3.5 rounded-2xl transition"
            >
              Try Live Demo
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-6 pt-3 text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-teal-600" /> Every feature unlocked free
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="w-4 h-4 text-teal-600" /> Cloud sync across phone &amp; laptop
            </span>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="bg-white rounded-3xl border-2 border-slate-200 p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-slate-400">Weighted GPA</p>
                  <p className="text-2xl font-extrabold text-slate-900">4.12 GPA</p>
                </div>
              </div>
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                +0.06% to B+
              </span>
            </div>

            <div className="space-y-2.5">
              {[
                { name: 'AP Computer Science A', pct: '91.38%', grade: 'A-', gpa: '4.7' },
                { name: 'Algebra 2 / Trigonometry', pct: '86.94%', grade: 'B', gpa: '3.0' },
                { name: 'AP Physics 1', pct: '82.03%', grade: 'B-', gpa: '3.7' },
              ].map((c) => (
                <div
                  key={c.name}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between"
                >
                  <div>
                    <p className="font-bold text-sm text-slate-800">{c.name}</p>
                    <p className="text-xs text-slate-500">
                      {c.pct} • {c.gpa} Weighted
                    </p>
                  </div>
                  <span className="text-xl font-extrabold text-teal-700">{c.grade}</span>
                </div>
              ))}
            </div>

            <div className="p-3.5 rounded-2xl bg-teal-50/70 border border-teal-200 text-xs text-teal-900 font-medium">
              <strong>Final Exam Solver:</strong> Score <strong>87.4%</strong> on your final to
              finish Algebra 2/Trig with a <strong>B+ (87.0%)</strong>.
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white border-t border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold">
              Everything your school portal is missing
            </h2>
            <p className="text-sm text-slate-600">
              Built for middle school, high school (Regular, Honors, AP/IB), and college credit
              GPAs.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-[#faf9f6] border border-slate-200 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base">1-Click Multi-Portal Sync</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Pull all of your classes, weighted categories, and due dates from Schoology, Canvas,
                Google Classroom, and Infinite Campus in one click.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#faf9f6] border border-slate-200 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                <Calculator className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base">What-If &amp; Final Exam Calculators</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Add hypothetical test scores, edit existing assignments, or solve the exact score
                you need on your final exam to reach your target grade.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#faf9f6] border border-slate-200 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <TrendingUp className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base">Deep Grade Analytics</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Track your chronological grade trajectory, recent 3-assignment momentum, score
                consistency, and biggest grade drags.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="mt-auto border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        GradeHub • Free Unified Grade &amp; GPA Tracker
      </footer>
    </div>
  );
}
