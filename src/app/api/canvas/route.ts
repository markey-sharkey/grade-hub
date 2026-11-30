import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { domain, token } = await req.json();

    if (!domain || !token) {
      return NextResponse.json({ error: 'Canvas URL and token are required.' }, { status: 400 });
    }

    const cleanDomain = domain.replace(/^https?:\/\//, '').replace(/\/$/, '');
    const headers = { Authorization: `Bearer ${token}` };

    const coursesRes = await fetch(
      `https://${cleanDomain}/api/v1/courses?enrollment_state=active&per_page=20`,
      { headers }
    );

    if (!coursesRes.ok) {
      return NextResponse.json(
        { error: 'Could not connect to Canvas. Check your school URL and token.' },
        { status: coursesRes.status }
      );
    }

    const rawCourses = await coursesRes.json();
    const validCourses = rawCourses.filter((c: { name?: string }) => c.name);

    const formatted = await Promise.all(
      validCourses.map(async (c: { id: number; name: string }) => {
        const [groupsRes, assignsRes] = await Promise.all([
          fetch(`https://${cleanDomain}/api/v1/courses/${c.id}/assignment_groups`, { headers }),
          fetch(
            `https://${cleanDomain}/api/v1/courses/${c.id}/assignments?include[]=submission&per_page=100`,
            { headers }
          ),
        ]);

        const groups = groupsRes.ok ? await groupsRes.json() : [];
        const assigns = assignsRes.ok ? await assignsRes.json() : [];

        const groupMap: Record<number, string> = {};
        if (Array.isArray(groups)) {
          groups.forEach((g: { id: number; name: string }) => {
            groupMap[g.id] = g.name;
          });
        }

        const categories = Array.isArray(groups)
          ? groups
              .filter((g: { group_weight?: number }) => (g.group_weight || 0) > 0)
              .map((g: { name: string; group_weight: number }) => ({
                name: g.name,
                weight: g.group_weight / 100,
              }))
          : [];

        const assignments = Array.isArray(assigns)
          ? assigns.map(
              (a: {
                id: number;
                name: string;
                assignment_group_id: number;
                points_possible: number;
                submission?: { score?: number | null };
              }) => ({
                id: String(a.id),
                name: a.name,
                category: groupMap[a.assignment_group_id] || 'General',
                earned: a.submission?.score ?? null,
                possible: a.points_possible || 0,
              })
            )
          : [];

        return {
          id: String(c.id),
          name: c.name,
          platform: 'Canvas',
          credits: 3.0,
          rigor: 'regular',
          categories,
          assignments,
        };
      })
    );

    return NextResponse.json({ courses: formatted });
  } catch {
    return NextResponse.json({ error: 'Server error while syncing Canvas.' }, { status: 500 });
  }
}
