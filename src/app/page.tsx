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
  UserCircle2,
  LogOut,
  Sparkles,
} from 'lucide-react';

type ThemeMode =
  | 'ivory'
  | 'earth'
  | 'terracotta'
  | 'monochrome'
  | 'jewel'
  | 'cream'
  | 'light'
  | 'dark'
  | 'neon'
  | 'midnight';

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
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 lg:px-12 py-4 w-full">
        <div className="max-w-[1600px] mx-auto w-full flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center font-extrabold text-lg">
                G
              </div>
              <div>
                <h1 className="font-extrabold text-lg leading-tight">GradeHub</h1>
                <p className="text-xs text-slate-500">Unified Grade &amp; GPA Tracker</p>
              </div>
            </div>

            {!user && (
              <button
                type="button"
                onClick={() => openAuthModal('signup')}
                className="lg:hidden bg-teal-600 text-white text-xs font-bold px-3.5 py-2 rounded-xl"
              >
                Sign Up Free
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="bg-slate-100 p-1 rounded-xl flex text-xs font-semibold overflow-x-auto">
              {(['middle', 'high', 'college'] as EducationLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  className={`px-3 py-1.5 rounded-lg capitalize whitespace-nowrap transition ${
                    level === lvl ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {lvl} School
                </button>
              ))}
            </div>

            {level === 'high' && (
              <button
                type="button"
                onClick={() => setWeightedGpa(!weightedGpa)}
                className="text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center gap-1.5"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-teal-600" />
                {weightedGpa ? 'Weighted' : 'Unweighted'}
              </button>
            )}

            <div className="flex items-center gap-1.5 border border-slate-200 bg-white rounded-xl px-2.5 py-1.5 text-xs">
              <Palette className="w-3.5 h-3.5 text-teal-600" />
              <select
                value={theme}
                onChange={(e) => handleThemeChange(e.target.value as ThemeMode)}
                className="bg-transparent font-semibold focus:outline-none"
              >
                <option value="ivory">Ivory &amp; Teal</option>
                <option value="light">Classic Light</option>
                <option value="earth">Muted Earth &amp; Moss</option>
                <option value="terracotta">Terracotta &amp; Cream</option>
                <option value="monochrome">Ink Monochrome</option>
                <option value="jewel">Maroon Jewel</option>
                <option value="cream">Warm Cream</option>
                <option value="dark">Slate Dark</option>
                <option value="neon">Dark &amp; Neon</option>
                <option value="midnight">Midnight OLED</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5"
            >
              <Link2 className="w-3.5 h-3.5" />
              Connect School
            </button>

            {user ? (
              <div className="flex items-center gap-1.5 border border-slate-200 bg-slate-50 rounded-xl px-3 py-1.5 text-xs">
                <UserCircle2 className="w-4 h-4 text-teal-600" />
                <span className="font-bold text-slate-700">{user.name}</span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-slate-400 hover:text-red-600 ml-1"
                  title="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('signup')}
                className="hidden lg:flex bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold px-4 py-2 rounded-xl items-center gap-1.5 shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Save Grades (Free Account)
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto w-full px-4 sm:px-8 lg:px-12 py-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase">
                {level === 'high' && weightedGpa ? 'Weighted GPA' : 'Cumulative GPA'}
              </p>
              <p className="text-3xl font-extrabold mt-1">{overallGpa}</p>
            </div>
            <GraduationCap className="w-9 h-9 text-teal-600" />
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <p className="text-xs font-bold text-slate-500 uppercase">Overall Average</p>
            <p className="text-3xl font-extrabold mt-1">{overallAvg}%</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <p className="text-xs font-bold text-slate-500 uppercase">Connected Portals</p>
            <p className="text-sm font-bold text-slate-700 mt-2">
              {Array.from(new Set(courses.map((c) => c.platform))).join(' • ')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
          {courses.map((course) => {
            const st = calculateCourseStats(course, level, weightedGpa);
            const selected = course.id === activeCourse.id;
            return (
              <button
                key={course.id}
                type="button"
                onClick={() => setSelectedId(course.id)}
                className={`text-left p-4 rounded-2xl border transition-all ${
                  selected
                    ? 'bg-white border-teal-600 ring-2 ring-teal-100 shadow-sm'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md">
                    {course.platform}
                  </span>
                  <span className="text-xl font-extrabold">{st.letter}</span>
                </div>
                <h2 className="font-bold text-sm text-slate-800 truncate">{course.name}</h2>
                <div className="flex items-center justify-between text-xs text-slate-500 mt-1.5">
                  <span className="font-semibold">
                    {st.hasGrade ? `${st.percentage}%` : 'N/A'}
                  </span>
                  <span>
                    {!st.hasGrade
                      ? 'No grade posted'
                      : level === 'college'
                      ? `${course.credits} Cr`
                      : `${st.gpaPoints.toFixed(1)} GPA`}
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
            className="text-left p-4 rounded-2xl border-2 border-dashed border-slate-300 bg-white/60 hover:bg-white hover:border-teal-500 transition flex flex-col justify-between min-h-[104px]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase text-slate-400">Schedule</span>
              <span className="text-lg font-extrabold text-teal-600">+</span>
            </div>
            <div>
              <p className="font-bold text-sm text-slate-700">Add N/A Class</p>
              <p className="text-[11px] text-slate-400">No grades posted yet</p>
            </div>
          </button>
        </div>
        <div className="bg-white px-5 py-3.5 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="font-bold text-slate-700">Course Settings:</span>

            {level === 'high' && (
              <label className="flex items-center gap-2 text-slate-600">
                Course Level:
                <select
                  value={activeCourse.rigor}
                  onChange={(e) => handleUpdateCourseMeta('rigor', e.target.value)}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-semibold text-slate-800"
                >
                  <option value="regular">Regular (4.0)</option>
                  <option value="honors">Honors (+0.5)</option>
                  <option value="ap_ib">AP / IB (+1.0)</option>
                </select>
              </label>
            )}

            <label className="flex items-center gap-2 text-slate-600">
              Official %:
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
                className="w-20 border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800"
              />
            </label>

            {level === 'college' && (
              <label className="flex items-center gap-2 text-slate-600">
                Credits:
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="10"
                  value={activeCourse.credits}
                  onChange={(e) =>
                    handleUpdateCourseMeta('credits', parseFloat(e.target.value) || 1)
                  }
                  className="w-16 border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800"
                />
              </label>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleDeleteCourse(activeCourse.id)}
            className="text-xs text-red-600 hover:text-red-700 font-bold flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" /> Remove Course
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
