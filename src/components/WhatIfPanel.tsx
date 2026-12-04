'use client';

import React, { useState } from 'react';
import {
  Course,
  CourseStats,
  Assignment,
  calculateCourseStats,
  percentageToLetter,
} from '@/lib/gradeEngine';
import { FlaskConical, RotateCcw, Plus, ArrowRight } from 'lucide-react';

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
  const defaultCat = course.categories.at(0)?.name || 'General';
  const [name, setName] = useState('');
  const [category, setCategory] = useState(defaultCat);
  const [earned, setEarned] = useState('95');
  const [possible, setPossible] = useState('100');

  const activeCategory = course.categories.some((c) => c.name === category)
    ? category
    : defaultCat;

  const earnedNum = parseFloat(earned);
  const possibleNum = parseFloat(possible);
  const validPreview = !Number.isNaN(earnedNum) && !Number.isNaN(possibleNum) && possibleNum > 0;

  const previewCourse: Course = validPreview
    ? {
        ...course,
        assignments: [
          {
            id: 'preview-temp',
            name: name.trim() || 'Hypothetical Score',
            category: activeCategory,
            earned: earnedNum,
            possible: possibleNum,
            isWhatIf: true,
          },
          ...course.assignments,
        ],
      }
    : course;

  const previewStats = calculateCourseStats(previewCourse, 'high', true);
  const delta = Number((previewStats.percentage - stats.percentage).toFixed(2));
  const hasWhatIf = course.assignments.some((a) => a.isWhatIf);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validPreview) return;

    onAddAssignment({
      id: `whatif-${Date.now()}`,
      name: name.trim() || `What-If ${activeCategory}`,
      category: activeCategory,
      earned: earnedNum,
      possible: possibleNum,
      isWhatIf: true,
    });
    setName('');
  };

  const applyPreset = (pct: number) => {
    const max = possibleNum > 0 ? possibleNum : 100;
    if (!(possibleNum > 0)) setPossible('100');
    setEarned(String(Number(((pct / 100) * max).toFixed(1))));
  };

  return (
    <div className="bg-[#181A1F] p-6 rounded-2xl border border-[#8E929B]/15 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-[#E11D48]" />
          <h3 className="font-semibold text-sm tracking-tight text-[#F5F5F7]">
            What-If Grade Simulator
          </h3>
        </div>
        {hasWhatIf && (
          <button
            type="button"
            onClick={onResetWhatIf}
            className="text-xs text-[#8E929B] hover:text-[#F5F5F7] flex items-center gap-1 font-medium transition"
          >
            <RotateCcw className="w-3 h-3" /> Reset
          </button>
        )}
      </div>

      {/* Live Projected Outcome Banner */}
      <div className="p-4 rounded-xl bg-[#0D0E11] border border-[#8E929B]/15 flex items-center justify-between">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-widest text-[#8E929B]">
            Projected Class Grade
          </p>
          <div className="flex items-center gap-2.5 mt-1">
            <span className="text-sm font-medium text-[#8E929B]">
              {stats.hasGrade ? `${stats.percentage}%` : 'N/A'}
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-[#8E929B]" />
            <span className="text-xl font-semibold text-[#F5F5F7]">
              {previewStats.percentage}% ({percentageToLetter(previewStats.percentage)})
            </span>
          </div>
        </div>

        {stats.hasGrade && validPreview && (
          <span
            className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
              delta >= 0
                ? 'bg-emerald-500/15 text-emerald-400'
                : 'bg-[#E11D48]/15 text-[#E11D48]'
            }`}
          >
            {delta >= 0 ? `+${delta}%` : `${delta}%`}
          </span>
        )}
      </div>

      {/* 1-Click Score Presets */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-[#8E929B] mr-1">Quick Target:</span>
        {[
          { label: '100% Ace', pct: 100 },
          { label: '93% A', pct: 93 },
          { label: '90% A-', pct: 90 },
          { label: '85% B', pct: 85 },
          { label: '75% C', pct: 75 },
        ].map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => applyPreset(p.pct)}
            className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-[#0D0E11] hover:bg-[#23262E] text-[#8E929B] hover:text-[#F5F5F7] border border-[#8E929B]/15 transition"
          >
            {p.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleAdd} className="space-y-3">
        <input
          type="text"
          placeholder="Assignment or exam name (e.g. Unit 4 Test)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full text-xs border border-[#8E929B]/20 rounded-xl px-3.5 py-2.5 bg-[#0D0E11] text-[#F5F5F7]"
        />

        {course.categories.length > 0 && (
          <select
            value={activeCategory}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full text-xs border border-[#8E929B]/20 rounded-xl px-3.5 py-2.5 bg-[#0D0E11] text-[#F5F5F7]"
          >
            {course.categories.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name} ({Math.round(c.weight * 100)}% weight)
              </option>
            ))}
          </select>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-[10px] uppercase tracking-wider text-[#8E929B] block mb-1">
              Points Earned
            </label>
            <input
              type="number"
              step="any"
              value={earned}
              onChange={(e) => setEarned(e.target.value)}
              className="w-full text-xs border border-[#8E929B]/20 rounded-xl px-3 py-2 bg-[#0D0E11] text-[#F5F5F7]"
              required
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-[#8E929B] block mb-1">
              Max Points
            </label>
            <input
              type="number"
              step="any"
              min="1"
              value={possible}
              onChange={(e) => setPossible(e.target.value)}
              className="w-full text-xs border border-[#8E929B]/20 rounded-xl px-3 py-2 bg-[#0D0E11] text-[#F5F5F7]"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full bg-[#E11D48] hover:bg-[#be123c] text-[#F5F5F7] text-xs font-semibold py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition"
        >
          <Plus className="w-3.5 h-3.5" /> Lock Into Simulation
        </button>
      </form>
    </div>
  );
}
