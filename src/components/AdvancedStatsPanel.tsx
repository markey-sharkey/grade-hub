'use client';

import React from 'react';
import { AdvancedStats } from '@/lib/gradeEngine';
import { BarChart3, TrendingUp, TrendingDown, Award, AlertCircle } from 'lucide-react';

interface AdvancedStatsPanelProps {
  stats: AdvancedStats;
}

export default function AdvancedStatsPanel({ stats }: AdvancedStatsPanelProps) {
  const isPositiveMomentum = stats.momentumDelta >= 0;

  return (
    <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-indigo-600" />
          Deep Grade Analytics
        </h3>
        <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
          {stats.nextTierLabel}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
          <p className="text-[11px] font-medium text-slate-500">Points Earned</p>
          <p className="text-base font-bold text-slate-800 mt-0.5">
            {stats.totalEarned} / {stats.totalPossible}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">{stats.pointsMissed} pts missed</p>
        </div>

        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
          <p className="text-[11px] font-medium text-slate-500">Mean / Median</p>
          <p className="text-base font-bold text-slate-800 mt-0.5">
            {stats.meanScore}% / {stats.medianScore}%
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">±{stats.stdDev}% consistency</p>
        </div>

        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
          <p className="text-[11px] font-medium text-slate-500">Recent Momentum</p>
          <p
            className={`text-base font-bold mt-0.5 flex items-center gap-1 ${
              isPositiveMomentum ? 'text-emerald-600' : 'text-red-600'
            }`}
          >
            {isPositiveMomentum ? (
              <TrendingUp className="w-4 h-4" />
            ) : (
              <TrendingDown className="w-4 h-4" />
            )}
            {isPositiveMomentum ? `+${stats.momentumDelta}%` : `${stats.momentumDelta}%`}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Last 3 ({stats.recentAverage}%) vs overall
          </p>
        </div>

        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
          <p className="text-[11px] font-medium text-slate-500">Assignments</p>
          <p className="text-base font-bold text-slate-800 mt-0.5">{stats.gradedCount} Graded</p>
          <p className="text-[11px] text-slate-500 mt-0.5">{stats.ungradedCount} ungraded</p>
        </div>
      </div>

      {(stats.highestAssignment || stats.biggestDrag) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
          {stats.highestAssignment && (
            <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200/80">
              <Award className="w-4 h-4 text-emerald-600 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-emerald-800 font-semibold">
                  Top Score ({stats.highestAssignment.pct}%)
                </p>
                <p className="text-slate-700 truncate">{stats.highestAssignment.name}</p>
              </div>
            </div>
          )}

          {stats.biggestDrag && (
            <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-amber-50/70 border border-amber-200/80">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-amber-900 font-semibold">
                  Biggest Grade Drag (-{stats.biggestDrag.pointsLost} pts)
                </p>
                <p className="text-slate-700 truncate">{stats.biggestDrag.name}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
