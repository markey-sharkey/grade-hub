'use client';

import React from 'react';
import { X, Check, Sparkles, Crown, Zap, Gift } from 'lucide-react';

export type PlanTier = 'free' | 'base' | 'pro';

interface PricingModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTier: PlanTier;
  isNewSignup?: boolean;
  hasUsedTrial?: boolean;
  onSelectTier: (tier: PlanTier, startTrial?: boolean) => void;
}

const PLANS: {
  id: PlanTier;
  name: string;
  price: string;
  subtitle: string;
  badge?: string;
  features: string[];
}[] = [
  {
    id: 'free',
    name: 'Free',
    price: '$0',
    subtitle: 'Unlimited classes & core GPA tracking',
    features: [
      'Unlimited synced classes across all portals',
      'Cumulative & Weighted GPA tracker',
      'Categorized Teacher Gradebook view',
      'Clean Ivory & Teal theme',
    ],
  },
  {
    id: 'base',
    name: 'Base',
    price: '$3',
    subtitle: 'What-If simulator, exam solver & themes',
    badge: 'Popular',
    features: [
      'Everything in Free',
      'What-If Grade Simulator & Category Breakdown',
      'Final Exam Score Solver',
      'Edit/delete assignments & reset',
      'All 10 custom color themes',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '$5',
    subtitle: 'Full analytics & grade trajectory chart',
    badge: 'Best Value',
    features: [
      'Everything in Base',
      'Deep Grade Analytics (Momentum & Consistency)',
      'Biggest Grade Drag & Next Grade Tier tracker',
      'Weighted Grade Trajectory Over Time chart',
    ],
  },
];

export default function PricingModal({
  isOpen,
  onClose,
  currentTier,
  isNewSignup = false,
  hasUsedTrial = false,
  onSelectTier,
}: PricingModalProps) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl max-w-5xl w-full p-6 sm:p-8 space-y-6 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="font-extrabold text-xl sm:text-2xl flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-teal-600" />
              {isNewSignup ? 'Welcome to GradeHub! Choose Your Plan' : 'Manage Your GradeHub Plan'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {isNewSignup
                ? 'Start with a free 7-day trial of GradeHub Pro, or continue with our unlimited-class Free plan.'
                : 'Upgrade anytime to unlock What-If simulations, custom themes, and deep grade analytics.'}
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 7-Day Free Pro Trial Banner */}
        {!hasUsedTrial && currentTier !== 'pro' && (
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-teal-600 to-emerald-600 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Gift className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-extrabold text-sm sm:text-base">
                  Try GradeHub Pro Free for 7 Days
                </p>
                <p className="text-xs text-teal-50">
                  Experience Deep Grade Analytics, Trajectory Charts, What-If Simulator &amp; all 10 themes free for 1 week.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onSelectTier('pro', true);
                onClose();
              }}
              className="bg-white text-teal-800 hover:bg-teal-50 font-extrabold text-xs sm:text-sm px-5 py-2.5 rounded-xl shrink-0 shadow-sm transition"
            >
              Start 7-Day Free Trial
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PLANS.map((plan) => {
            const isCurrent = currentTier === plan.id && !isNewSignup;
            const isPro = plan.id === 'pro';
            const isBase = plan.id === 'base';

            return (
              <div
                key={plan.id}
                className={`rounded-2xl border p-5 sm:p-6 flex flex-col justify-between space-y-5 ${
                  isPro
                    ? 'border-teal-600 ring-2 ring-teal-100 bg-teal-50/20'
                    : isBase
                    ? 'border-slate-300 bg-white'
                    : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-base flex items-center gap-1.5">
                      {isPro && <Crown className="w-4 h-4 text-teal-600" />}
                      {isBase && <Zap className="w-4 h-4 text-teal-600" />}
                      {plan.name}
                    </span>
                    {plan.badge && (
                      <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800">
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="text-3xl font-extrabold">{plan.price}</span>
                    <span className="text-xs text-slate-500"> / month</span>
                    <p className="text-xs text-slate-500 mt-1">{plan.subtitle}</p>
                  </div>

                  <ul className="space-y-2 pt-2 border-t border-slate-100">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2 text-xs text-slate-700">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => {
                    onSelectTier(plan.id, false);
                    onClose();
                  }}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold transition ${
                    isCurrent
                      ? 'bg-slate-200 text-slate-500 cursor-default'
                      : isPro
                      ? 'bg-teal-600 hover:bg-teal-700 text-white shadow-sm'
                      : isBase
                      ? 'bg-slate-900 hover:bg-slate-800 text-white'
                      : 'bg-white hover:bg-slate-100 text-slate-800 border border-slate-300'
                  }`}
                >
                  {isCurrent ? 'Current Plan' : `Choose ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
