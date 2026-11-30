'use client';

import React, { useState } from 'react';
import { Course, CourseStats, Assignment } from '@/lib/gradeEngine';
import { Plus, RotateCcw, TrendingUp } from 'lucide-react';

interface WhatIfPanelProps {
  course: Course;
  stats: CourseStats;
  onAddAssignment: (assignment: Assignment) => void;
  onResetWhatIf: () => void;
}

export default function WhatIfPanel({
  course,
  stats,
  onAddAssignment,
  onResetWhatIf,
}: WhatIfPanelProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [earned, setEarned] = useState('');
  const [possible, setPossible] = useState('100');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !earned || !possible) return;

    const chosenCategory = category || course.categories.at(0)?.name || 'General';

    onAddAssignment({
      id: `whatif-${Date.now()}`,
      name,
      category: chosenCategory,
      earned: parseFloat(earned),
      possible: parseFloat(possible),
      isWhatIf: true,
    });

    setName('');
    setEarned('');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-indigo-600" />
          Category Breakdown
        </h3>
        {course.categories.length === 0 ? (
          <p className="text-xs text-slate-500">Total Points Grading (No category weights)</p>
        ) : (
          <div className="space-y-3">
            {course.categories.map((cat) => {
              const data = stats.categoryBreakdown[cat.name];
              const pct = data ? data.percentage : 0;
              return (
                <div key={cat.name} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>
                      {cat.name} ({Math.round(cat.weight * 100)}%)
                    </span>
                    <span className="font-semibold">{data ? `${pct}%` : '--'}</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-indigo-600 h-full rounded-full transition-all"
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white p-5 rounded-xl border border-slate-200 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-sm">What-If Simulator</h3>
          <button
            type="button"
            onClick={onResetWhatIf}
            className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" /> Reset
          </button>
        </div>

        <input
          type="text"
          placeholder="Hypothetical assignment name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2"
        />

        {course.categories.length > 0 && (
          <select
            value={category || course.categories.at(0)!.name}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white"
          >
            {course.categories.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        )}

        <div className="flex gap-2">
          <input
            type="number"
            step="any"
            placeholder="Earned"
            value={earned}
            onChange={(e) => setEarned(e.target.value)}
            className="w-1/2 text-sm border border-slate-300 rounded-lg px-3 py-2"
          />
          <input
            type="number"
            step="any"
            placeholder="Possible"
            value={possible}
            onChange={(e) => setPossible(e.target.value)}
            className="w-1/2 text-sm border border-slate-300 rounded-lg px-3 py-2"
          />
        </div>

        <button
          type="submit"
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium py-2 rounded-lg flex items-center justify-center gap-1"
        >
          <Plus className="w-4 h-4" /> Test Score
        </button>
      </form>
    </div>
  );
}
