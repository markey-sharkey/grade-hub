'use client';

import React, { useState } from 'react';
import { Calculator } from 'lucide-react';

interface FinalExamCalcProps {
  currentPercentage: number;
}

export default function FinalExamCalc({ currentPercentage }: FinalExamCalcProps) {
  const [targetGrade, setTargetGrade] = useState('90');
  const [finalWeight, setFinalWeight] = useState('20');

  const weight = parseFloat(finalWeight) / 100;
  const target = parseFloat(targetGrade);

  let neededDisplay = '--';
  let statusColor = 'text-indigo-600';

  if (weight > 0 && weight < 1 && !isNaN(target)) {
    const needed = (target - currentPercentage * (1 - weight)) / weight;
    neededDisplay = `${needed.toFixed(1)}%`;
    if (needed > 100) statusColor = 'text-amber-600';
    if (needed <= 0) {
      neededDisplay = '0% (Already secured!)';
      statusColor = 'text-emerald-600';
    }
  }

  return (
    <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
      <h3 className="font-semibold text-sm flex items-center gap-2">
        <Calculator className="w-4 h-4 text-indigo-600" />
        Final Exam Target Solver
      </h3>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[11px] font-medium text-slate-500">Target Grade (%)</label>
          <input
            type="number"
            step="any"
            value={targetGrade}
            onChange={(e) => setTargetGrade(e.target.value)}
            className="w-full text-sm border border-slate-300 rounded-lg px-3 py-1.5 mt-1"
          />
        </div>
        <div>
          <label className="text-[11px] font-medium text-slate-500">Final Weight (%)</label>
          <input
            type="number"
            step="any"
            value={finalWeight}
            onChange={(e) => setFinalWeight(e.target.value)}
            className="w-full text-sm border border-slate-300 rounded-lg px-3 py-1.5 mt-1"
          />
        </div>
      </div>

      <div className="p-3 bg-slate-50 rounded-lg text-center border border-slate-100">
        <p className="text-xs text-slate-500">Score needed on Final Exam:</p>
        <p className={`text-xl font-bold mt-0.5 ${statusColor}`}>{neededDisplay}</p>
      </div>
    </div>
  );
}
