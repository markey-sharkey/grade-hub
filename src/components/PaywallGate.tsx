'use client';

import React from 'react';
import { Lock } from 'lucide-react';
import { PlanTier } from './PricingModal';

interface PaywallGateProps {
  locked: boolean;
  requiredTier: Exclude<PlanTier, 'free'>;
  featureName: string;
  onUnlock: (reason: string) => void;
  children: React.ReactNode;
}

export default function PaywallGate({
  locked,
  requiredTier,
  featureName,
  onUnlock,
  children,
}: PaywallGateProps) {
  if (!locked) return <>{children}</>;

  const label = requiredTier === 'pro' ? 'Pro ($5/mo)' : 'Base ($3/mo)';

  return (
    <div className="relative rounded-xl overflow-hidden">
      <div className="pointer-events-none select-none blur-[3px] opacity-60">{children}</div>
      <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] flex flex-col items-center justify-center p-4 text-center">
        <div className="w-9 h-9 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-sm mb-2">
          <Lock className="w-4 h-4" />
        </div>
        <p className="font-bold text-sm text-slate-900">{featureName}</p>
        <p className="text-xs text-slate-600 mt-0.5 max-w-xs">
          Available on GradeHub {label} and above.
        </p>
        <button
          type="button"
          onClick={() => onUnlock(`Upgrade to ${label} to unlock ${featureName}.`)}
          className="mt-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-lg shadow-sm transition"
        >
          Unlock with {label}
        </button>
      </div>
    </div>
  );
}
