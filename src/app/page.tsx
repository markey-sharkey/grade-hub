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
import ConnectModal from '@/components/ConnectModal';
import GradeChart from '@/components/GradeChart';
import FinalExamCalc from '@/components/FinalExamCalc';
import AdvancedStatsPanel from '@/components/AdvancedStatsPanel';
import AuthModal, { UserAccount } from '@/components/AuthModal';
import LandingPage from '@/components/LandingPage';
import {
  GraduationCap,
  SlidersHorizontal,
  Link2,
  Trash2,
  Palette,
  LogOut,
  Sparkles,
} from 'lucide-react';

type ThemeMode = 'ivory' | 'light' | 'dark' | 'midnight';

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
  const [level, setLevel] = useState<EducationLevel>('high');
  const [weightedGpa, setWeightedGpa] = useState<boolean>(true);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [authOpen, setAuthOpen] = useState<boolean>(false);
  const [authDefaultMode, setAuthDefaultMode] = useState<'signin' | 'signup'>('signup');
  const [previewDemo, setPreviewDemo] = useState<boolean>(false);
  const [mounted, setMounted] = useState<boolean>(false);

  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'ivory';
    return (localStorage.getItem('gradehub_theme') as ThemeMode) || 'ivory';
  });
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

  const handleThemeChange = (newTheme: ThemeMode) => {
    setTheme(newTheme);
    localStorage.setItem('gradehub_theme', newTheme);
  };

  const updateAndSaveCourses = (updated: Course[]) => {
    setCourses(updated);
    if (user?.id) {
      syncCoursesToSupabase(user.id, updated);
    }
  };

  const handleImportCourses = (incoming: Course[], replaceAll: boolean) => {
    const withSnapshots = incoming.map((c) => ({
      ...c,
      originalAssignments: c.originalAssignments || c.assignments,
    }));
    const existingReal = courses.filter((c) => !c.id.startsWith('demo-'));
    const nextCourses = replaceAll ? withSnapshots : [...existingReal, ...withSnapshots];
    updateAndSaveCourses(nextCourses);
    if (withSnapshots.length > 0) setSelectedId(withSnapshots.at(0)!.id);
  };

  const activeCourse = courses.find((c) => c.id === selectedId) || courses.at(0)!;
  const activeStats = calculateCourseStats(activeCourse, level, weightedGpa);
  const advancedStats = calculateAdvancedStats(
    activeCourse,
    activeStats.percentage,
    activeStats.hasGrade
  );
  const overallGpa = calculateOverallGpa(courses, level, weightedGpa);
  const gradedCourses = courses.filter(
    (c) => calculateCourseStats(c, level, weightedGpa).hasGrade
  );
  const overallAvg =
    gradedCourses.length > 0
      ? (
          gradedCourses.reduce(
            (s, c) => s + calculateCourseStats(c, level, weightedGpa).percentage,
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
  return (
    <div
      data-theme={theme}
      suppressHydrationWarning
      className="theme-shell min-h-screen w-full transition-colors duration-200"
    >
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200/80 px-6 lg:px-12 h-16 flex items-center w-full">
        <div className="max-w-[1640px] mx-auto w-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-zinc-900 text-white flex items-center justify-center font-semibold text-sm tracking-tight">
              G
            </div>
            <span className="font-semibold text-base tracking-tight">GradeHub</span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden md:flex bg-slate-100/90 p-0.5 rounded-lg text-xs font-medium">
              {(['middle', 'high', 'college'] as EducationLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  className={`px-3 py-1 rounded-md capitalize transition ${
                    level === lvl
                      ? 'bg-white text-zinc-900 shadow-xs font-semibold'
                      : 'text-slate-500 hover:text-zinc-900'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            {level === 'high' && (
              <button
                type="button"
                onClick={() => setWeightedGpa(!weightedGpa)}
                className="text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 transition flex items-center gap-1.5"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-teal-600" />
                {weightedGpa ? 'Weighted' : 'Unweighted'}
              </button>
            )}

            <div className="hidden sm:flex items-center gap-1.5 border border-slate-200/90 bg-white rounded-lg px-2.5 py-1.5 text-xs">
              <Palette className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={theme}
                onChange={(e) => handleThemeChange(e.target.value as ThemeMode)}
                className="bg-transparent font-medium focus:outline-none cursor-pointer"
              >
                <option value="ivory">Alabaster</option>
                <option value="light">Pure Light</option>
                <option value="dark">Obsidian</option>
                <option value="midnight">OLED Black</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium px-3.5 py-1.5 rounded-lg transition flex items-center gap-1.5"
            >
              <Link2 className="w-3.5 h-3.5" />
              Sync
            </button>

            {user ? (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200 text-xs">
                <span className="font-medium text-slate-600 hidden sm:inline">{user.name}</span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-slate-400 hover:text-red-600 p-1 rounded-md transition"
                  title="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('signup')}
                className="bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium px-3.5 py-1.5 rounded-lg transition flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-[1640px] mx-auto w-full px-6 lg:px-12 py-8 space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pb-2">
          <div className="bg-white px-6 py-5 rounded-2xl border border-slate-200/80 flex items-baseline justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-widest text-slate-400">
                {level === 'high' && weightedGpa ? 'Weighted GPA' : 'Cumulative GPA'}
              </p>
              <p className="text-4xl font-semibold tracking-tight mt-1.5">{overallGpa}</p>
            </div>
            <GraduationCap className="w-5 h-5 text-teal-600/80" />
          </div>

          <div className="bg-white px-6 py-5 rounded-2xl border border-slate-200/80">
            <p className="text-[11px] font-medium uppercase tracking-widest text-slate-400">
              Composite Average
            </p>
            <p className="text-4xl font-semibold tracking-tight mt-1.5">{overallAvg}%</p>
          </div>

          <div className="bg-white px-6 py-5 rounded-2xl border border-slate-200/80">
            <p className="text-[11px] font-medium uppercase tracking-widest text-slate-400">
              Active Courses
            </p>
            <p className="text-4xl font-semibold tracking-tight mt-1.5">
              {gradedCourses.length}
              <span className="text-sm font-normal text-slate-400 ml-2">
                / {courses.length} enrolled
              </span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {courses.map((course) => {
            const st = calculateCourseStats(course, level, weightedGpa);
            const selected = course.id === activeCourse.id;
            return (
              <button
                key={course.id}
                type="button"
                onClick={() => setSelectedId(course.id)}
                className={`text-left p-4 rounded-2xl border transition-all duration-150 ${
                  selected
                    ? 'bg-white border-zinc-900 shadow-sm'
                    : 'bg-white/70 border-slate-200/80 hover:bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                    {course.platform}
                  </span>
                  <span
                    className={`text-lg font-semibold tracking-tight ${
                      st.hasGrade ? 'text-zinc-900' : 'text-slate-400'
                    }`}
                  >
                    {st.letter}
                  </span>
                </div>
                <h2 className="font-medium text-sm text-zinc-900 truncate">{course.name}</h2>
                <div className="flex items-center justify-between text-xs text-slate-500 mt-1">
                  <span>{st.hasGrade ? `${st.percentage}%` : 'N/A'}</span>
                  <span>
                    {!st.hasGrade
                      ? 'Pending'
                      : level === 'college'
                      ? `${course.credits} Cr`
                      : `${st.gpaPoints.toFixed(1)}`}
                  </span>
                </div>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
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
            }}
            className="text-left p-4 rounded-2xl border border-dashed border-slate-300/90 bg-transparent hover:bg-white hover:border-slate-400 transition flex flex-col justify-between min-h-[104px]"
          >
            <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
              + Schedule
            </span>
            <div>
              <p className="font-medium text-sm text-slate-700">Add N/A Class</p>
              <p className="text-[11px] text-slate-400">No grades posted</p>
            </div>
          </button>
        </div>
        <div className="bg-white px-5 py-3 rounded-2xl border border-slate-200/80 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-5 text-xs">
            <span className="font-medium text-zinc-900">{activeCourse.name}</span>

            {level === 'high' && (
              <label className="flex items-center gap-2 text-slate-500">
                Weighting
                <select
                  value={activeCourse.rigor}
                  onChange={(e) => handleUpdateCourseMeta('rigor', e.target.value)}
                  className="border border-slate-200 rounded-lg px-2.5 py-1 bg-slate-50/60 font-medium text-zinc-900 focus:outline-none"
                >
                  <option value="regular">Regular (4.0)</option>
                  <option value="honors">Honors (+0.5)</option>
                  <option value="ap_ib">AP / IB (+1.0)</option>
                </select>
              </label>
            )}

            <label className="flex items-center gap-2 text-slate-500">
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
                className="w-20 border border-slate-200 rounded-lg px-2.5 py-1 bg-slate-50/60 font-medium text-zinc-900 focus:outline-none"
              />
            </label>

            {level === 'college' && (
              <label className="flex items-center gap-2 text-slate-500">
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
                  className="w-16 border border-slate-200 rounded-lg px-2.5 py-1 bg-slate-50/60 font-medium text-zinc-900 focus:outline-none"
                />
              </label>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleDeleteCourse(activeCourse.id)}
            className="text-xs text-slate-400 hover:text-red-600 font-medium flex items-center gap-1.5 transition"
          >
            <Trash2 className="w-3.5 h-3.5" /> Remove
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-6">
            <WhatIfPanel
              course={activeCourse}
              stats={activeStats}
              onAddAssignment={handleAddWhatIf}
              onResetWhatIf={handleResetAssignments}
            />
            <FinalExamCalc currentPercentage={activeStats.hasGrade ? activeStats.percentage : 0} />
          </div>

          <div className="lg:col-span-8 space-y-6">
            <AdvancedStatsPanel stats={advancedStats} />
            <GradeChart history={activeStats.history} />
            <AssignmentList
              course={activeCourse}
              stats={activeStats}
              onEditAssignment={handleEditAssignment}
              onDeleteAssignment={handleDeleteAssignment}
              onResetAssignments={handleResetAssignments}
            />
          </div>
        </div>
      </main>

      <ConnectModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onImportCourses={handleImportCourses}
      />

      <AuthModal
        isOpen={authOpen}
        defaultMode={authDefaultMode}
        onClose={() => setAuthOpen(false)}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}
