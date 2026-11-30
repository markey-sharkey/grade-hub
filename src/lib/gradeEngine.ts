export type EducationLevel = 'middle' | 'high' | 'college';
export type CourseRigor = 'regular' | 'honors' | 'ap_ib';

export interface CategoryWeight {
  name: string;
  weight: number;
  officialPercentage?: number;
}

export interface Assignment {
  id: string;
  name: string;
  category: string;
  earned: number | null;
  possible: number;
  date?: string;
  isWhatIf?: boolean;
  isModified?: boolean;
}

export interface Course {
  id: string;
  name: string;
  platform:
    | 'Canvas'
    | 'Schoology'
    | 'PowerSchool'
    | 'Infinite Campus'
    | 'Google Classroom'
    | 'Manual';
  credits: number;
  rigor: CourseRigor;
  officialPercentage?: number;
  categories: CategoryWeight[];
  assignments: Assignment[];
  originalAssignments?: Assignment[];
}

export interface CourseStats {
  hasGrade: boolean;
  percentage: number;
  letter: string;
  gpaPoints: number;
  categoryBreakdown: Record<string, { earned: number; possible: number; percentage: number }>;
  history: { label: string; percentage: number; name?: string }[];
}

export interface AdvancedStats {
  totalEarned: number;
  totalPossible: number;
  pointsMissed: number;
  meanScore: number;
  medianScore: number;
  stdDev: number;
  recentAverage: number;
  momentumDelta: number;
  gradedCount: number;
  ungradedCount: number;
  nextTierLabel: string;
  highestAssignment: { name: string; pct: number } | null;
  lowestAssignment: { name: string; pct: number } | null;
  biggestDrag: { name: string; pointsLost: number } | null;
}

export function percentageToLetter(pct: number): string {
  if (pct >= 93) return 'A';
  if (pct >= 90) return 'A-';
  if (pct >= 87) return 'B+';
  if (pct >= 83) return 'B';
  if (pct >= 80) return 'B-';
  if (pct >= 77) return 'C+';
  if (pct >= 73) return 'C';
  if (pct >= 70) return 'C-';
  if (pct >= 67) return 'D+';
  if (pct >= 63) return 'D';
  if (pct >= 60) return 'D-';
  return 'F';
}

export function letterToBaseGpa(letter: string): number {
  const scale: Record<string, number> = {
    A: 4.0,
    'A-': 3.7,
    'B+': 3.3,
    B: 3.0,
    'B-': 2.7,
    'C+': 2.3,
    C: 2.0,
    'C-': 1.7,
    'D+': 1.3,
    D: 1.0,
    'D-': 0.7,
    F: 0.0,
  };
  return scale[letter] ?? 0.0;
}

const parseDueTime = (d?: string) => {
  if (!d) return Number.MAX_SAFE_INTEGER;
  const parts = d.split('/').map(Number);
  if (parts.length === 3) {
    const m = parts.at(0)!;
    const day = parts.at(1)!;
    const yRaw = parts.at(2)!;
    const yr = yRaw < 100 ? 2000 + yRaw : yRaw;
    return new Date(yr, m - 1, day).getTime();
  }
  return new Date(d).getTime() || Number.MAX_SAFE_INTEGER;
};

export function calculateCourseStats(
  course: Course,
  level: EducationLevel,
  weighted: boolean
): CourseStats {
  const graded = course.assignments.filter(
    (a) => a.earned !== null && (a.possible > 0 || a.earned > 0)
  );
  const hasOfficial =
  typeof course.officialPercentage === 'number' &&
  !Number.isNaN(course.officialPercentage) &&
  !(course.platform === 'Schoology' && graded.length === 0 && course.officialPercentage === 100);

  const hasChanges =
    course.assignments.some((a) => a.isWhatIf || a.isModified) ||
    (Array.isArray(course.originalAssignments) &&
      course.assignments.length !== course.originalAssignments.length);

  const hasGrade =
    course.platform === 'Schoology'
      ? hasOfficial || hasChanges
      : graded.length > 0 || hasOfficial;

  const categoryBreakdown: Record<
    string,
    { earned: number; possible: number; percentage: number }
  > = {};

  for (const a of graded) {
    if (!categoryBreakdown[a.category]) {
      categoryBreakdown[a.category] = { earned: 0, possible: 0, percentage: 0 };
    }
    categoryBreakdown[a.category].earned += a.earned!;
    categoryBreakdown[a.category].possible += a.possible;
  }

  for (const cat of Object.keys(categoryBreakdown)) {
    const { earned, possible } = categoryBreakdown[cat];
    const catMeta = course.categories.find((c) => c.name === cat);
    const catHasEdits =
      course.assignments.some((a) => a.category === cat && (a.isWhatIf || a.isModified)) ||
      (Array.isArray(course.originalAssignments) &&
        course.assignments.filter((a) => a.category === cat).length !==
          course.originalAssignments.filter((a) => a.category === cat).length);

    if (typeof catMeta?.officialPercentage === 'number' && !catHasEdits) {
      categoryBreakdown[cat].percentage = Number(catMeta.officialPercentage.toFixed(2));
    } else {
      categoryBreakdown[cat].percentage =
        possible > 0 ? Number(((earned / possible) * 100).toFixed(2)) : 100;
    }
  }

  let percentage = 0;
  const activeCategories = course.categories.filter((c) => categoryBreakdown[c.name]);

  if (activeCategories.length > 0) {
    const totalWeight = activeCategories.reduce((s, c) => s + c.weight, 0);
    const weightedSum = activeCategories.reduce((s, c) => {
      return s + categoryBreakdown[c.name].percentage * (c.weight / totalWeight);
    }, 0);
    percentage = Number(weightedSum.toFixed(2));
  } else if (graded.length > 0) {
    const totEarned = graded.reduce((s, a) => s + a.earned!, 0);
    const totPossible = graded.reduce((s, a) => s + a.possible, 0);
    percentage = totPossible > 0 ? Number(((totEarned / totPossible) * 100).toFixed(2)) : 100;
  }

  if (hasOfficial && !hasChanges) {
    percentage = Number(course.officialPercentage!.toFixed(2));
  }

  const letter = hasGrade ? percentageToLetter(percentage) : 'N/A';
  let gpaPoints = hasGrade ? letterToBaseGpa(letter) : 0;

  if (hasGrade && level === 'high' && weighted && gpaPoints > 0) {
    if (course.rigor === 'honors') gpaPoints += 0.5;
    if (course.rigor === 'ap_ib') gpaPoints += 1.0;
  }

  const chronological = [...graded].sort((a, b) => parseDueTime(a.date) - parseDueTime(b.date));

  const history = chronological.map((item, idx) => {
    const slice = chronological.slice(0, idx + 1);
    let stepPct = 100;

    if (course.categories.length > 0) {
      const catSums: Record<string, { e: number; p: number }> = {};
      for (const s of slice) {
        if (!catSums[s.category]) catSums[s.category] = { e: 0, p: 0 };
        catSums[s.category].e += s.earned!;
        catSums[s.category].p += s.possible;
      }
      const activeCats = course.categories.filter(
        (c) => catSums[c.name] && catSums[c.name].p > 0
      );
      if (activeCats.length > 0) {
        const wTotal = activeCats.reduce((sum, c) => sum + c.weight, 0);
        stepPct = activeCats.reduce((sum, c) => {
          const { e, p } = catSums[c.name];
          const cPct = Math.min(105, (e / p) * 100);
          return sum + cPct * (c.weight / wTotal);
        }, 0);
      }
    } else {
      const e = slice.reduce((sum, s) => sum + s.earned!, 0);
      const p = slice.reduce((sum, s) => sum + s.possible, 0);
      stepPct = p > 0 ? Math.min(105, (e / p) * 100) : 100;
    }

    if (idx === chronological.length - 1) {
      stepPct = percentage;
    }

    return {
      label: item.date || `#${idx + 1}`,
      name: item.name,
      percentage: Number(stepPct.toFixed(2)),
    };
  });

  return { hasGrade, percentage, letter, gpaPoints, categoryBreakdown, history };
}
export function calculateOverallGpa(
  courses: Course[],
  level: EducationLevel,
  weighted: boolean
): string {
  const gradedCourses = courses.filter((c) => calculateCourseStats(c, level, weighted).hasGrade);
  if (gradedCourses.length === 0) return '0.00';

  if (level === 'college') {
    const totalCredits = gradedCourses.reduce((s, c) => s + c.credits, 0);
    if (totalCredits === 0) return '0.00';
    const qualityPoints = gradedCourses.reduce((s, c) => {
      const { gpaPoints } = calculateCourseStats(c, level, false);
      return s + gpaPoints * c.credits;
    }, 0);
    return (qualityPoints / totalCredits).toFixed(2);
  }

  const sum = gradedCourses.reduce(
    (s, c) => s + calculateCourseStats(c, level, weighted).gpaPoints,
    0
  );
  return (sum / gradedCourses.length).toFixed(2);
}

export function parsePastedGrades(
  courseName: string,
  platform: Course['platform'],
  rigor: CourseRigor,
  credits: number,
  rawText: string
): Course {
  const lines = rawText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const assignments: Assignment[] = [];
  const scoreRegex = /(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/;

  for (let i = 0; i < lines.length; i++) {
    const match = lines.at(i)!.match(scoreRegex);
    if (match) {
      const earned = parseFloat(match.at(1)!);
      const possible = parseFloat(match.at(2)!);
      let title = lines.at(i)!.replace(scoreRegex, '').replace(/[-–|:]/g, '').trim();
      if (title.length < 2 && i > 0) {
        title = lines.at(i - 1)!;
      }
      if (title && (possible > 0 || earned > 0)) {
        assignments.push({
          id: `manual-${Date.now()}-${i}`,
          name: title.slice(0, 80),
          category: 'General',
          earned,
          possible,
        });
      }
    }
  }

  return {
    id: `course-${Date.now()}`,
    name: courseName || 'Imported Course',
    platform,
    credits,
    rigor,
    categories: [],
    assignments,
    originalAssignments: assignments,
  };
}

function computeNextTierLabel(pct: number, hasGrade: boolean): string {
  if (!hasGrade) return 'No Grade Posted (N/A)';
  const thresholds = [
    { min: 93, label: 'A' },
    { min: 90, label: 'A-' },
    { min: 87, label: 'B+' },
    { min: 83, label: 'B' },
    { min: 80, label: 'B-' },
    { min: 77, label: 'C+' },
    { min: 73, label: 'C' },
    { min: 70, label: 'C-' },
    { min: 67, label: 'D+' },
    { min: 63, label: 'D' },
    { min: 60, label: 'D-' },
  ];
  if (pct >= 93) return 'Top Grade Tier (A)';
  const next = [...thresholds].reverse().find((t) => t.min > pct);
  if (!next) return 'Top Grade Tier (A)';
  const gap = (next.min - pct).toFixed(2);
  return `+${gap}% to ${next.label} (${next.min}%)`;
}

export function calculateAdvancedStats(
  course: Course,
  currentPct: number,
  hasGrade = true
): AdvancedStats {
  const graded = course.assignments.filter((a) => a.earned !== null && a.possible > 0);
  const ungradedCount = course.assignments.filter((a) => a.earned === null).length;
  const nextTierLabel = computeNextTierLabel(currentPct, hasGrade);

  if (graded.length === 0) {
    return {
      totalEarned: 0,
      totalPossible: 0,
      pointsMissed: 0,
      meanScore: currentPct,
      medianScore: currentPct,
      stdDev: 0,
      recentAverage: currentPct,
      momentumDelta: 0,
      gradedCount: 0,
      ungradedCount,
      nextTierLabel,
      highestAssignment: null,
      lowestAssignment: null,
      biggestDrag: null,
    };
  }

  const totalEarned = Number(graded.reduce((s, a) => s + a.earned!, 0).toFixed(1));
  const totalPossible = Number(graded.reduce((s, a) => s + a.possible, 0).toFixed(1));
  const pointsMissed = Number(Math.max(0, totalPossible - totalEarned).toFixed(1));

  const chronological = [...graded].sort((a, b) => parseDueTime(a.date) - parseDueTime(b.date));

  const scoredItems = chronological.map((a) => ({
    name: a.name,
    pct: Number(((a.earned! / a.possible) * 100).toFixed(1)),
    pointsLost: Number((a.possible - a.earned!).toFixed(1)),
  }));

  const sortedPcts = [...scoredItems].map((x) => x.pct).sort((a, b) => a - b);
  const mid = Math.floor(sortedPcts.length / 2);
  const medianScore =
    sortedPcts.length % 2 !== 0
      ? sortedPcts.at(mid)!
      : Number(((sortedPcts.at(mid - 1)! + sortedPcts.at(mid)!) / 2).toFixed(1));

  const meanScore = Number(
    (scoredItems.reduce((s, x) => s + x.pct, 0) / scoredItems.length).toFixed(1)
  );

  const variance =
    scoredItems.reduce((sum, x) => sum + Math.pow(x.pct - meanScore, 2), 0) / scoredItems.length;
  const stdDev = Number(Math.sqrt(variance).toFixed(1));

  const recentSlice = scoredItems.slice(-3);
  const recentAverage = Number(
    (recentSlice.reduce((s, x) => s + x.pct, 0) / recentSlice.length).toFixed(1)
  );
  const momentumDelta = Number((recentAverage - currentPct).toFixed(1));

  const byPct = [...scoredItems].sort((a, b) => b.pct - a.pct);
  const byLoss = [...scoredItems].sort((a, b) => b.pointsLost - a.pointsLost);

  return {
    totalEarned,
    totalPossible,
    pointsMissed,
    meanScore,
    medianScore,
    stdDev,
    recentAverage,
    momentumDelta,
    gradedCount: graded.length,
    ungradedCount,
    nextTierLabel,
    highestAssignment: { name: byPct.at(0)!.name, pct: byPct.at(0)!.pct },
    lowestAssignment: {
      name: byPct.at(byPct.length - 1)!.name,
      pct: byPct.at(byPct.length - 1)!.pct,
    },
    biggestDrag:
      byLoss.at(0)!.pointsLost > 0
        ? { name: byLoss.at(0)!.name, pointsLost: byLoss.at(0)!.pointsLost }
        : null,
  };
}
