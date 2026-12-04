'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Course,
  EducationLevel,
  calculateCourseStats,
  calculateOverallGpa,
  calculateAdvancedStats,
  Assignment,
} from '@/lib/gradeEngine';
import { supabase } from '@/lib/supabase';
import WhatIfPanel from '@/components/WhatIfPanel';
import AssignmentList from '@/components/AssignmentList';
import GradeChart from '@/components/GradeChart';
import FinalExamCalc from '@/components/FinalExamCalc';
import AdvancedStatsPanel from '@/components/AdvancedStatsPanel';
import AuthModal, { UserAccount } from '@/components/AuthModal';
import LandingPage from '@/components/LandingPage';
import {
  BarChart3,
  ListChecks,
  Calculator,
  Plus,
  Trash2,
  LogOut,
  Sparkles,
  ChevronDown,
} from 'lucide-react';

type WorkspaceTab = 'analytics' | 'assignments' | 'simulators';
type AccentMode = 'crimson' | 'cobalt';

const INITIAL_COURSES: Course[] = [
  {
    id: 'demo-ap-calc',
    name: 'AP Calculus BC',
    platform: 'Schoology',
    credits: 4.0,
    rigor: 'ap_ib',
    categories: [
      { name: 'Tests', weight: 0.6 },
      { name: 'Quizzes', weight: 0.25 },
      { name: 'Homework', weight: 0.15 },
    ],
    assignments: [
      { id: '1', name: 'Unit 2 Derivatives Test', category: 'Tests', earned: 91, possible: 100 },
      { id: '2', name: 'Chain Rule Quiz', category: 'Quizzes', earned: 23, possible: 25 },
      { id: '3', name: 'Unit 1 Limits Test', category: 'Tests', earned: 86, possible: 100 },
      { id: '4', name: 'Problem Set 3', category: 'Homework', earned: 20, possible: 20 },
    ],
    originalAssignments: [
      { id: '1', name: 'Unit 2 Derivatives Test', category: 'Tests', earned: 91, possible: 100 },
      { id: '2', name: 'Chain Rule Quiz', category: 'Quizzes', earned: 23, possible: 25 },
      { id: '3', name: 'Unit 1 Limits Test', category: 'Tests', earned: 86, possible: 100 },
      { id: '4', name: 'Problem Set 3', category: 'Homework', earned: 20, possible: 20 },
    ],
  },
];

export default function DashboardPage() {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [courses, setCourses] = useState<Course[]>(INITIAL_COURSES);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_COURSES.at(0)!.id);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('analytics');
  const [level, setLevel] = useState<EducationLevel>('high');
  const [accent, setAccent] = useState<AccentMode>('crimson');
  const [authOpen, setAuthOpen] = useState<boolean>(false);
  const [authDefaultMode, setAuthDefaultMode] = useState<'signin' | 'signup'>('signup');
  const [previewDemo, setPreviewDemo] = useState<boolean>(false);
  const [mounted, setMounted] = useState<boolean>(false);
  const syncCoursesToSupabase = useCallback(async (userId: string, nextCourses: Course[]) => {
    const realCourses = nextCourses.filter((c) => !c.id.startsWith('demo-'));
    const totalAssignments = realCourses.reduce((sum, c) => sum + c.assignments.length, 0);

    await supabase
      .from('profiles')
      .update({
        courses: nextCourses,
        course_count: realCourses.length,
        assignment_count: totalAssignments,
        last_active_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);
  }, []);

  const loadSupabaseProfile = useCallback(
    async (userId: string, email: string, fallbackName: string) => {
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, courses')
        .eq('id', userId)
        .single();

      setUser({
        id: userId,
        name: profile?.full_name || fallbackName || email.split('@').at(0) || 'Student',
        email,
      });

      await supabase
        .from('profiles')
        .update({ last_active_at: new Date().toISOString() })
        .eq('id', userId);

      const savedCourses = Array.isArray(profile?.courses) ? (profile.courses as Course[]) : [];
      const finalCourses = savedCourses.length > 0 ? savedCourses : INITIAL_COURSES;
      setCourses(finalCourses);
      setSelectedId(finalCourses.at(0)!.id);
    },
    []
  );

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        loadSupabaseProfile(
          session.user.id,
          session.user.email || '',
          session.user.user_metadata?.full_name || ''
        );
      }
    });

    const handleExtensionMessage = (event: MessageEvent) => {
      if (event.data?.type === 'GRADEHUB_SYNC' && Array.isArray(event.data.courses)) {
        const incoming: Course[] = event.data.courses.map((c: Course) => ({
          ...c,
          originalAssignments: c.assignments,
        }));
        if (incoming.length > 0) {
          setCourses((prev) => {
            const existingReal = prev.filter((c) => !c.id.startsWith('demo-'));
            const byName = new Map(existingReal.map((c) => [c.name, c]));

            for (const inc of incoming) {
              const old = byName.get(inc.name);
              if (old) {
                byName.set(inc.name, {
                  ...inc,
                  id: old.id,
                  rigor: old.rigor !== 'regular' ? old.rigor : inc.rigor,
                  credits: old.credits !== 1 ? old.credits : inc.credits,
                  officialPercentage:
                    inc.officialPercentage !== undefined
                      ? inc.officialPercentage
                      : old.officialPercentage,
                  originalAssignments: inc.assignments,
                });
              } else {
                byName.set(inc.name, inc);
              }
            }

            const merged = Array.from(byName.values());
            supabase.auth.getSession().then(({ data: { session } }) => {
              if (session?.user) {
                syncCoursesToSupabase(session.user.id, merged);
              }
            });
            return merged;
          });
          setSelectedId(incoming.at(0)!.id);
          setPreviewDemo(true);
        }
        if (event.source && 'postMessage' in event.source) {
          (event.source as Window).postMessage({ type: 'GRADEHUB_ACK' }, '*');
        }
      }
    };

    window.addEventListener('message', handleExtensionMessage);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('message', handleExtensionMessage);
    };
  }, [loadSupabaseProfile, syncCoursesToSupabase]);

  const openAuthModal = (mode: 'signin' | 'signup') => {
    setAuthDefaultMode(mode);
    setAuthOpen(true);
  };

  const handleAuthSuccess = async (account: UserAccount, isNewSignup: boolean) => {
    setUser(account);
    if (isNewSignup) {
      setCourses(INITIAL_COURSES);
      setSelectedId(INITIAL_COURSES.at(0)!.id);
    } else {
      await loadSupabaseProfile(account.id, account.email, account.name);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setPreviewDemo(false);
    setCourses(INITIAL_COURSES);
    setSelectedId(INITIAL_COURSES.at(0)!.id);
  };

  const updateAndSaveCourses = (updated: Course[]) => {
    setCourses(updated);
    if (user?.id) {
      syncCoursesToSupabase(user.id, updated);
    }
  };

  const activeCourse = courses.find((c) => c.id === selectedId) || courses.at(0)!;
  const activeStats = calculateCourseStats(activeCourse, level, true);
  const advancedStats = calculateAdvancedStats(
    activeCourse,
    activeStats.percentage,
    activeStats.hasGrade
  );

  const weightedGpa = calculateOverallGpa(courses, level, true);
  const unweightedGpa = calculateOverallGpa(courses, level, false);
  const gradedCourses = courses.filter((c) => calculateCourseStats(c, level, true).hasGrade);
  const overallAvg =
    gradedCourses.length > 0
      ? (
          gradedCourses.reduce(
            (s, c) => s + calculateCourseStats(c, level, true).percentage,
            0
          ) / gradedCourses.length
        ).toFixed(2)
      : '0.00';

  const ensureSnapshot = (c: Course): Assignment[] =>
    c.originalAssignments ? c.originalAssignments : c.assignments;

  const handleAddWhatIf = (newItem: Assignment) => {
    const updated = courses.map((c) =>
      c.id === activeCourse.id
        ? {
            ...c,
            originalAssignments: ensureSnapshot(c),
            assignments: [newItem, ...c.assignments],
          }
        : c
    );
    updateAndSaveCourses(updated);
  };

  const handleEditAssignment = (editedItem: Assignment) => {
    const updated = courses.map((c) =>
      c.id === activeCourse.id
        ? {
            ...c,
            originalAssignments: ensureSnapshot(c),
            assignments: c.assignments.map((a) => (a.id === editedItem.id ? editedItem : a)),
          }
        : c
    );
    updateAndSaveCourses(updated);
  };

  const handleDeleteAssignment = (assignmentId: string) => {
    const updated = courses.map((c) =>
      c.id === activeCourse.id
        ? {
            ...c,
            originalAssignments: ensureSnapshot(c),
            assignments: c.assignments.filter((a) => a.id !== assignmentId),
          }
        : c
    );
    updateAndSaveCourses(updated);
  };

  const handleResetAssignments = () => {
    const restored = courses.map((c) => {
      if (c.id !== activeCourse.id) return c;
      const base = c.originalAssignments
        ? c.originalAssignments
        : c.assignments.filter((a) => !a.isWhatIf);
      return {
        ...c,
        assignments: base.map((a) => ({ ...a, isWhatIf: false, isModified: false })),
      };
    });
    updateAndSaveCourses(restored);
  };

  const handleUpdateCourseMeta = (
    field: 'rigor' | 'credits' | 'officialPercentage',
    value: string | number | undefined
  ) => {
    const updated = courses.map((c) =>
      c.id === activeCourse.id ? { ...c, [field]: value } : c
    );
    updateAndSaveCourses(updated);
  };

  const handleAddNaClass = () => {
    const name = window.prompt('Enter class name (e.g., World Lit/Writ - 1020):');
    if (!name || !name.trim()) return;
    const newCourse: Course = {
      id: `manual-na-${Date.now()}`,
      name: name.trim(),
      platform: 'Schoology',
      credits: 1,
      rigor: /\b(AP|IB)\b/i.test(name)
        ? 'ap_ib'
        : /\bHonors\b/i.test(name)
        ? 'honors'
        : 'regular',
      categories: [],
      assignments: [],
      originalAssignments: [],
    };
    const next = [...courses, newCourse];
    updateAndSaveCourses(next);
    setSelectedId(newCourse.id);
  };

  const handleDeleteCourse = (idToRemove: string) => {
    const remaining = courses.filter((c) => c.id !== idToRemove);
    const nextList = remaining.length > 0 ? remaining : INITIAL_COURSES;
    updateAndSaveCourses(nextList);
    setSelectedId(nextList.at(0)!.id);
  };

  if (!mounted) return null;

  if (!user && !previewDemo) {
    return (
      <>
        <LandingPage onOpenAuth={openAuthModal} onQuickDemo={() => setPreviewDemo(true)} />
        <AuthModal
          isOpen={authOpen}
          defaultMode={authDefaultMode}
          onClose={() => setAuthOpen(false)}
          onSuccess={handleAuthSuccess}
        />
      </>
    );
  }
  const accentColor = accent === 'crimson' ? '#E11D48' : '#0071E3';

  return (
    <div
      data-accent={accent}
      suppressHydrationWarning
      className="porsche-shell min-h-screen w-full flex flex-col"
    >
      <header className="sticky top-0 z-30 bg-[#181A1F]/90 backdrop-blur-md border-b border-[#8E929B]/15 px-6 lg:px-12 h-14 flex items-center">
        <div className="max-w-[1640px] mx-auto w-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs tracking-tight text-[#F5F5F7]"
              style={{ backgroundColor: accentColor }}
            >
              G
            </div>
            <span className="font-semibold text-sm tracking-tight text-[#F5F5F7]">GradeHub</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex bg-[#0D0E11] p-0.5 rounded-lg border border-[#8E929B]/15 text-[11px] font-medium">
              {(['middle', 'high', 'college'] as EducationLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  className={`px-2.5 py-1 rounded-md capitalize transition ${
                    level === lvl
                      ? 'bg-[#181A1F] text-[#F5F5F7]'
                      : 'text-[#8E929B] hover:text-[#F5F5F7]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setAccent(accent === 'crimson' ? 'cobalt' : 'crimson')}
              className="hidden md:flex items-center gap-1.5 text-[11px] font-medium text-[#8E929B] hover:text-[#F5F5F7] px-2.5 py-1 rounded-lg border border-[#8E929B]/15 bg-[#0D0E11] transition"
              title="Switch Accent"
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: accentColor }}
              />
              {accent === 'crimson' ? 'Crimson' : 'Cobalt'}
            </button>

            {user ? (
              <div className="flex items-center gap-2.5 pl-2 border-l border-[#8E929B]/15 text-xs">
                <span className="font-medium text-[#8E929B] hidden sm:inline">{user.name}</span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-[#8E929B] hover:text-[#E11D48] p-1 transition"
                  title="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('signup')}
                style={{ backgroundColor: accentColor }}
                className="text-[#F5F5F7] text-xs font-medium px-3.5 py-1.5 rounded-lg transition flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-[1640px] mx-auto w-full px-6 lg:px-12 py-6 space-y-6 flex-1">
        {/* Persistent Context & Telemetry Strip */}
        <section className="bg-[#181A1F] rounded-2xl p-5 lg:px-7 border border-[#8E929B]/15 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="space-y-2.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative inline-flex items-center">
                <select
                  value={activeCourse.id}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="appearance-none bg-[#0D0E11] text-[#F5F5F7] font-semibold text-base sm:text-lg tracking-tight pl-4 pr-10 py-2 rounded-xl border border-[#8E929B]/20 focus:outline-none cursor-pointer"
                >
                  {courses.map((c) => {
                    const st = calculateCourseStats(c, level, true);
                    const gradeLabel = st.hasGrade ? `${st.letter} • ${st.percentage}%` : 'N/A';
                    return (
                      <option key={c.id} value={c.id}>
                        {c.name}  —  {gradeLabel}
                      </option>
                    );
                  })}
                </select>
                <ChevronDown className="w-4 h-4 text-[#8E929B] pointer-events-none absolute right-3.5" />
              </div>

              <span
                className="text-lg font-bold tracking-tight px-3 py-1 rounded-lg"
                style={{
                  backgroundColor: 'rgba(225, 29, 72, 0.14)',
                  color: accentColor,
                }}
              >
                {activeStats.hasGrade
                  ? `${activeStats.letter} (${activeStats.percentage}%)`
                  : 'N/A'}
              </span>

              <button
                type="button"
                onClick={handleAddNaClass}
                className="text-xs font-medium text-[#8E929B] hover:text-[#F5F5F7] px-2.5 py-1.5 rounded-lg border border-[#8E929B]/15 bg-[#0D0E11] flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" /> Add Class
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#8E929B]">
              {level === 'high' && (
                <label className="flex items-center gap-1.5">
                  Level
                  <select
                    value={activeCourse.rigor}
                    onChange={(e) => handleUpdateCourseMeta('rigor', e.target.value)}
                    className="rounded-lg px-2 py-1 text-xs font-medium border border-[#8E929B]/20 bg-[#0D0E11] text-[#F5F5F7]"
                  >
                    <option value="regular">Regular (4.0)</option>
                    <option value="honors">Honors (+0.5)</option>
                    <option value="ap_ib">AP / IB (+1.0)</option>
                  </select>
                </label>
              )}

              <label className="flex items-center gap-1.5">
                Override %
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="110"
                  placeholder="Auto"
                  value={activeCourse.officialPercentage ?? ''}
                  onChange={(e) =>
                    handleUpdateCourseMeta(
                      'officialPercentage',
                      e.target.value === '' ? undefined : parseFloat(e.target.value)
                    )
                  }
                  className="w-20 rounded-lg px-2 py-1 text-xs font-medium border border-[#8E929B]/20 bg-[#0D0E11] text-[#F5F5F7]"
                />
              </label>

              {level === 'college' && (
                <label className="flex items-center gap-1.5">
                  Credits
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="10"
                    value={activeCourse.credits}
                    onChange={(e) =>
                      handleUpdateCourseMeta('credits', parseFloat(e.target.value) || 1)
                    }
                    className="w-16 rounded-lg px-2 py-1 text-xs font-medium border border-[#8E929B]/20 bg-[#0D0E11] text-[#F5F5F7]"
                  />
                </label>
              )}

              <button
                type="button"
                onClick={() => handleDeleteCourse(activeCourse.id)}
                className="text-[#8E929B] hover:text-[#E11D48] flex items-center gap-1 transition ml-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Remove
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6 sm:gap-10 pt-4 xl:pt-0 border-t xl:border-t-0 xl:border-l border-[#8E929B]/15 xl:pl-8 shrink-0">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-widest text-[#8E929B]">
                Weighted GPA
              </p>
              <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F5F5F7] mt-0.5">
                {weightedGpa}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-medium uppercase tracking-widest text-[#8E929B]">
                Unweighted GPA
              </p>
              <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F5F5F7] mt-0.5">
                {unweightedGpa}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-medium uppercase tracking-widest text-[#8E929B]">
                Average
              </p>
              <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F5F5F7] mt-0.5">
                {overallAvg}%
              </p>
            </div>
          </div>
        </section>
        {/* Precision Component Tabs */}
        <div className="flex items-center justify-between border-b border-[#8E929B]/15">
          <div className="flex items-center gap-2">
            {(
              [
                { id: 'analytics', label: 'Analytics & Trajectory', icon: BarChart3 },
                {
                  id: 'assignments',
                  label: `Assignments (${activeCourse.assignments.length})`,
                  icon: ListChecks,
                },
                { id: 'simulators', label: 'What-If & Final Exam', icon: Calculator },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative px-4 py-3 text-xs sm:text-sm font-medium flex items-center gap-2 transition ${
                    isActive
                      ? 'text-[#F5F5F7]'
                      : 'text-[#8E929B] hover:text-[#F5F5F7]'
                  }`}
                >
                  <Icon
                    className="w-4 h-4"
                    style={{ color: isActive ? accentColor : undefined }}
                  />
                  {tab.label}
                  {isActive && (
                    <span
                      className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full"
                      style={{ backgroundColor: accentColor }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Viewport (Zero-Scroll Focused Panels) */}
        {activeTab === 'analytics' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5">
              <AdvancedStatsPanel stats={advancedStats} />
            </div>
            <div className="lg:col-span-7">
              <GradeChart history={activeStats.history} />
            </div>
          </div>
        )}

        {activeTab === 'assignments' && (
          <div className="w-full">
            <AssignmentList
              course={activeCourse}
              stats={activeStats}
              onEditAssignment={handleEditAssignment}
              onDeleteAssignment={handleDeleteAssignment}
              onResetAssignments={handleResetAssignments}
            />
          </div>
        )}

        {activeTab === 'simulators' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6">
              <WhatIfPanel
                course={activeCourse}
                stats={activeStats}
                onAddAssignment={handleAddWhatIf}
                onResetWhatIf={handleResetAssignments}
              />
            </div>
            <div className="lg:col-span-6">
              <FinalExamCalc
                currentPercentage={activeStats.hasGrade ? activeStats.percentage : 0}
              />
            </div>
          </div>
        )}
      </main>

      <AuthModal
        isOpen={authOpen}
        defaultMode={authDefaultMode}
        onClose={() => setAuthOpen(false)}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}
