'use client';

import React, { useState } from 'react';
import { Course, CourseStats, Assignment } from '@/lib/gradeEngine';
import {
  Pencil,
  Trash2,
  RotateCcw,
  Check,
  X,
  ChevronDown,
  ChevronRight,
  FolderOpen,
} from 'lucide-react';

interface AssignmentListProps {
  course: Course;
  stats: CourseStats;
  onEditAssignment: (updated: Assignment) => void;
  onDeleteAssignment: (assignmentId: string) => void;
  onResetAssignments: () => void;
}

export default function AssignmentList({
  course,
  stats,
  onEditAssignment,
  onDeleteAssignment,
  onResetAssignments,
}: AssignmentListProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [collapsedCats, setCollapsedCats] = useState<Record<string, boolean>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editEarned, setEditEarned] = useState('');
  const [editPossible, setEditPossible] = useState('');

  const hasModifications =
    course.assignments.some((a) => a.isWhatIf || a.isModified) ||
    (Array.isArray(course.originalAssignments) &&
      course.assignments.length !== course.originalAssignments.length);

  const knownCatNames = course.categories.map((c) => c.name);
  const extraCatNames = Array.from(
    new Set(course.assignments.map((a) => a.category).filter((c) => !knownCatNames.includes(c)))
  );
  const allCategories = [...knownCatNames, ...extraCatNames];
  if (allCategories.length === 0) allCategories.push('General');

  const weightMap = new Map(course.categories.map((c) => [c.name, c.weight]));

  const toggleCategoryCollapse = (catName: string) => {
    setCollapsedCats((prev) => ({ ...prev, [catName]: !prev[catName] }));
  };

  const startEditing = (a: Assignment) => {
    setEditingId(a.id);
    setEditName(a.name);
    setEditCategory(a.category);
    setEditEarned(a.earned !== null ? String(a.earned) : '');
    setEditPossible(String(a.possible));
  };

  const saveEdit = (original: Assignment) => {
    const parsedEarned = editEarned.trim() === '' ? null : parseFloat(editEarned);
    const parsedPossible = parseFloat(editPossible);
    if (Number.isNaN(parsedPossible) || parsedPossible < 0) return;

    onEditAssignment({
      ...original,
      name: editName.trim() || original.name,
      category: editCategory || original.category,
      earned: parsedEarned !== null && !Number.isNaN(parsedEarned) ? parsedEarned : null,
      possible: parsedPossible,
      isModified: true,
    });
    setEditingId(null);
  };

  const visibleCategories =
    selectedCategory === 'ALL'
      ? allCategories
      : allCategories.filter((c) => c === selectedCategory);
  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-sm flex items-center gap-2">
            Categorized Gradebook ({course.assignments.length} items)
            {hasModifications && (
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                Edited
              </span>
            )}
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Grouped by teacher grading category • Click edit or delete to test grade changes
          </p>
        </div>

        <div className="flex items-center gap-2">
          {allCategories.length > 1 && (
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-medium"
            >
              <option value="ALL">All Categories ({allCategories.length})</option>
              {allCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          )}

          {hasModifications && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                onResetAssignments();
              }}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-1.5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset to Original
            </button>
          )}
        </div>
      </div>

      {course.assignments.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-500">
          No graded assignments posted in this course yet. Use the What-If Simulator on the left to add hypothetical scores!
        </div>
      ) : (
        <div className="divide-y divide-slate-200">
          {visibleCategories.map((catName) => {
            const items = course.assignments.filter((a) => a.category === catName);
            if (items.length === 0 && selectedCategory === 'ALL') return null;

            const catStat = stats.categoryBreakdown[catName];
            const weight = weightMap.get(catName);
            const isCollapsed = !!collapsedCats[catName];

            return (
              <div key={catName} className="bg-white">
                <button
                  type="button"
                  onClick={() => toggleCategoryCollapse(catName)}
                  className="w-full px-5 py-3 bg-slate-50 hover:bg-slate-100/80 flex items-center justify-between text-left transition"
                >
                  <div className="flex items-center gap-2">
                    {isCollapsed ? (
                      <ChevronRight className="w-4 h-4 text-slate-500" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500" />
                    )}
                    <FolderOpen className="w-4 h-4 text-indigo-600" />
                    <span className="font-bold text-xs text-slate-800">{catName}</span>
                    {typeof weight === 'number' && weight > 0 && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                        {Math.round(weight * 100)}% Weight
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400">({items.length})</span>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    {catStat ? (
                      <>
                        <span className="text-slate-500 font-mono">
                          {catStat.earned} / {catStat.possible}
                        </span>
                        <span className="font-bold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
                          {catStat.percentage}%
                        </span>
                      </>
                    ) : (
                      <span className="text-slate-400">No graded points</span>
                    )}
                  </div>
                </button>
                {!isCollapsed && (
                  <div className="divide-y divide-slate-100">
                    {items.map((a) => {
                      const isEditing = editingId === a.id;
                      const pct =
                        a.earned !== null && a.possible > 0
                          ? `${Math.round((a.earned / a.possible) * 100)}%`
                          : a.earned !== null && a.possible === 0
                          ? 'EC'
                          : 'Ungraded';

                      if (isEditing) {
                        return (
                          <div
                            key={a.id}
                            className="px-5 py-3 bg-indigo-50/40 flex flex-wrap items-center gap-2 text-xs"
                          >
                            <input
                              type="text"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="flex-1 min-w-[160px] border border-slate-300 rounded px-2.5 py-1.5 bg-white font-medium"
                              placeholder="Assignment title"
                            />
                            <select
                              value={editCategory}
                              onChange={(e) => setEditCategory(e.target.value)}
                              className="border border-slate-300 rounded px-2 py-1.5 bg-white"
                            >
                              {allCategories.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                step="any"
                                value={editEarned}
                                onChange={(e) => setEditEarned(e.target.value)}
                                className="w-16 border border-slate-300 rounded px-2 py-1.5 bg-white text-right font-mono"
                                placeholder="Earned"
                              />
                              <span className="text-slate-400">/</span>
                              <input
                                type="number"
                                step="any"
                                value={editPossible}
                                onChange={(e) => setEditPossible(e.target.value)}
                                className="w-16 border border-slate-300 rounded px-2 py-1.5 bg-white text-right font-mono"
                                placeholder="Max"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => saveEdit(a)}
                              className="p-1.5 rounded bg-emerald-600 text-white hover:bg-emerald-700"
                              title="Save"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="p-1.5 rounded bg-slate-200 text-slate-700 hover:bg-slate-300"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={a.id}
                          className={`px-5 py-3 flex items-center justify-between gap-3 text-sm group hover:bg-slate-50/70 ${
                            a.isWhatIf
                              ? 'bg-indigo-50/40'
                              : a.isModified
                              ? 'bg-amber-50/40'
                              : ''
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-slate-800 truncate">{a.name}</p>
                              {a.isWhatIf && (
                                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 shrink-0">
                                  What-If
                                </span>
                              )}
                              {a.isModified && !a.isWhatIf && (
                                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 shrink-0">
                                  Edited
                                </span>
                              )}
                            </div>
                            {a.date && (
                              <p className="text-[11px] text-slate-400 mt-0.5">Due {a.date}</p>
                            )}
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <div className="text-right">
                              <p className="font-semibold text-slate-800 text-xs">
                                {a.earned !== null ? `${a.earned} / ${a.possible}` : `-- / ${a.possible}`}
                              </p>
                              <p className="text-[11px] text-slate-500">{pct}</p>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => startEditing(a)}
                                className="p-1.5 rounded text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition"
                                title="Edit assignment"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteAssignment(a.id)}
                                className="p-1.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                                title="Delete assignment"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
