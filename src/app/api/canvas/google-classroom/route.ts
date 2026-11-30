import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { accessToken } = await req.json();
    if (!accessToken) {
      return NextResponse.json({ error: 'Google access token is required.' }, { status: 400 });
    }

    const baseApi = atob('aHR0cHM6Ly9jbGFzc3Jvb20uZ29vZ2xlYXBpcy5jb20vdjEvY291cnNlcw==');
    const headers = { Authorization: `Bearer ${accessToken}` };

    const coursesRes = await fetch(`${baseApi}?courseStates=ACTIVE`, { headers });

    if (!coursesRes.ok) {
      return NextResponse.json(
        { error: 'Google Classroom denied access or token expired.' },
        { status: coursesRes.status }
      );
    }

    const { courses = [] } = await coursesRes.json();

    const formatted = await Promise.all(
      courses.map(async (c: { id: string; name: string }) => {
        const [workRes, subRes] = await Promise.all([
          fetch(`${baseApi}/${c.id}/courseWork`, { headers }),
          fetch(`${baseApi}/${c.id}/courseWork/-/studentSubmissions`, { headers }),
        ]);

        const { courseWork = [] } = workRes.ok ? await workRes.json() : {};
        const { studentSubmissions = [] } = subRes.ok ? await subRes.json() : {};

        const gradeMap: Record<string, number | null> = {};
        for (const sub of studentSubmissions) {
          gradeMap[sub.courseWorkId] = sub.assignedGrade ?? null;
        }

        const assignments = courseWork
          .filter((w: { maxPoints?: number }) => (w.maxPoints || 0) > 0)
          .map((w: { id: string; title: string; maxPoints: number }) => ({
            id: w.id,
            name: w.title,
            category: 'General',
            earned: gradeMap[w.id] ?? null,
            possible: w.maxPoints,
          }));

        return {
          id: `gc-${c.id}`,
          name: c.name,
          platform: 'Google Classroom',
          credits: 1.0,
          rigor: 'regular',
          categories: [],
          assignments,
        };
      })
    );

    return NextResponse.json({ courses: formatted });
  } catch {
    return NextResponse.json({ error: 'Server error syncing Google Classroom.' }, { status: 500 });
  }
}
