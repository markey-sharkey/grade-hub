(function () {
  const schoolKeywords = [
    'schoology',
    'fuhsd.org',
    'instructure',
    'classroom.google',
    'powerschool',
    'infinitecampus',
    'aeries',
    'skyward',
    'blackboard',
    'brightspace',
  ];
  if (!schoolKeywords.some((k) => location.hostname.toLowerCase().includes(k))) return;
  if (document.getElementById('gradehub-sync-btn')) return;

  const APP_URL = 'https://grade-hub-7ujr.vercel.app';
  const host = location.hostname.toLowerCase();

  const detectPlatform = () => {
    if (host.includes('schoology')) return 'Schoology';
    if (host.includes('instructure')) return 'Canvas';
    if (host.includes('classroom.google')) return 'Google Classroom';
    if (host.includes('powerschool')) return 'PowerSchool';
    if (host.includes('infinitecampus') || host.includes('fuhsd.org')) return 'Infinite Campus';
    return 'Manual';
  };

  const platform = detectPlatform();

  const btn = document.createElement('button');
  btn.id = 'gradehub-sync-btn';
  btn.innerText = '⚡ Sync to GradeHub';
  Object.assign(btn.style, {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    zIndex: '99999',
    backgroundColor: '#0d9488',
    color: '#ffffff',
    border: 'none',
    borderRadius: '999px',
    padding: '10px 18px',
    fontSize: '13px',
    fontWeight: '700',
    cursor: 'pointer',
    boxShadow: '0 4px 14px rgba(0,0,0,0.2)',
    fontFamily: 'system-ui, sans-serif',
  });

  const cleanTitle = (el, fallback) => {
    if (!el) return fallback;
    const clone = el.cloneNode(true);
    clone.querySelectorAll('.visually-hidden, .sr-only').forEach((n) => n.remove());
    return (
      clone.textContent
        .replace(/Category$/i, '')
        .replace(/assignment$/i, '')
        .replace(/assessment$/i, '')
        .replace(/\s+/g, ' ')
        .trim() || fallback
    );
  };

  const detectRigor = (name) =>
    /\b(AP|IB)\b/i.test(name)
      ? 'ap_ib'
      : /\bHonors\b/i.test(name)
      ? 'honors'
      : 'regular';

  async function scrapeCanvas() {
    const res = await fetch(
      '/api/v1/courses?enrollment_state=active&include[]=total_scores&per_page=50',
      { credentials: 'include' }
    );
    if (!res.ok) throw new Error('Canvas fetch failed');
    const rawCourses = await res.json();

    const courses = [];
    for (const c of rawCourses) {
      if (!c.name) continue;
      const enrollment = Array.isArray(c.enrollments)
        ? c.enrollments.find((e) => e.type === 'student') || c.enrollments.at(0)
        : null;

      const officialPercentage =
        typeof enrollment?.computed_current_score === 'number'
          ? enrollment.computed_current_score
          : undefined;

      const groupsRes = await fetch(
        `/api/v1/courses/${c.id}/assignment_groups?include[]=assignments&include[]=submission`,
        { credentials: 'include' }
      );
      const groups = groupsRes.ok ? await groupsRes.json() : [];

      const categories = [];
      const assignments = [];

      for (const g of groups) {
        if (typeof g.group_weight === 'number' && g.group_weight > 0) {
          categories.push({ name: g.name, weight: g.group_weight / 100 });
        }
        for (const a of g.assignments || []) {
          const earned =
            typeof a.submission?.score === 'number' ? a.submission.score : null;
          const possible = typeof a.points_possible === 'number' ? a.points_possible : 0;
          if (earned !== null && (possible > 0 || earned > 0)) {
            const d = a.due_at ? new Date(a.due_at) : null;
            const date =
              d && !Number.isNaN(d.getTime())
                ? `${d.getMonth() + 1}/${d.getDate()}/${String(d.getFullYear()).slice(-2)}`
                : undefined;
            assignments.push({
              id: `cvs-${a.id}`,
              name: a.name.slice(0, 75),
              category: g.name || 'General',
              earned,
              possible,
              date,
            });
          }
        }
      }

      if (assignments.length > 0 || officialPercentage !== undefined) {
        courses.push({
          id: `cvs-c-${c.id}`,
          name: c.name,
          platform: 'Canvas',
          credits: 3,
          rigor: detectRigor(c.name),
          officialPercentage,
          categories,
          assignments,
        });
      }
    }
    return courses;
  }
  async function scrapeSchoology() {
    const res = await fetch('/grades/grades', { credentials: 'include' });
    if (!res.ok) throw new Error('Schoology fetch failed');
    const html = await res.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');

    const courses = [];
    const scoreRx = /(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/;
    const weightRx = /\((\d+(?:\.\d+)?)%\)/;

    const courseBlocks = Array.from(doc.querySelectorAll('.gradebook-course'));

    for (const [idx, block] of courseBlocks.entries()) {
      const titleEl = block.querySelector('.gradebook-course-title');
      const name = titleEl
        ? titleEl.textContent.split(':').at(0).replace(/\s+/g, ' ').trim()
        : `Course ${idx + 1}`;

      if (/tutorial|advisee|advisory|counseling|hub/i.test(name)) continue;

      const headerContainerText = (
        titleEl?.parentElement?.textContent ||
        block.querySelector('.period-row')?.textContent ||
        ''
      ).replace(/\s+/g, ' ');
      const headerPctMatch = headerContainerText.match(/\b[A-DF][+-]?\s*\((\d+(?:\.\d+)?)%\)/);
      const officialPercentage = headerPctMatch ? parseFloat(headerPctMatch.at(1)) : undefined;

      const categories = [];
      const catOfficialPct = {};
      const seenCats = new Set();

      block.querySelectorAll('tr.category-row').forEach((catRow) => {
        const catTitle = cleanTitle(catRow.querySelector('.title'), '');
        const weightEl = catRow.querySelector('.percentage-contrib, .weight');
        const wMatch = (weightEl ? weightEl.textContent : catRow.textContent).match(weightRx);

        const catGradeText =
          catRow.querySelector('td.grade-column, .grade-column, .rounded-grade')?.textContent ||
          '';
        const pctMatch = catGradeText.match(/(\d+(?:\.\d+)?)%/);
        const lastPct = pctMatch ? parseFloat(pctMatch.at(1)) : undefined;

        if (catTitle && !seenCats.has(catTitle)) {
          seenCats.add(catTitle);
          if (typeof lastPct === 'number') catOfficialPct[catTitle] = lastPct;
          categories.push({
            name: catTitle,
            weight: wMatch ? parseFloat(wMatch.at(1)) / 100 : 0,
            officialPercentage: lastPct,
          });
        }
      });

      const totalWeight = categories.reduce((sum, c) => sum + c.weight, 0);
      const finalCategories = totalWeight > 0 ? categories : [];

      const assignments = [];
      const letterItems = [];
      let currentCat = finalCategories.at(0)?.name || 'General';

      const rows = Array.from(block.querySelectorAll('tr'));
      for (const [rIdx, row] of rows.entries()) {
        if (row.classList.contains('category-row')) {
          const cName = cleanTitle(row.querySelector('.title'), '');
          if (cName) currentCat = cName;
          continue;
        }
        if (!row.classList.contains('item-row')) continue;
        if (row.classList.contains('dropped') || row.textContent.includes('Excused')) continue;

        const aTitle = cleanTitle(row.querySelector('.title'), `Assignment ${rIdx + 1}`);
        const dueElText = row.querySelector('.due-date')?.textContent || row.textContent;
        const dueMatch = dueElText.match(/(\d{1,2}\/\d{1,2}\/\d{2,4})/);
        const date = dueMatch ? dueMatch.at(1) : undefined;

        const gradeCell = row.querySelector('td.grade-column, .grade-column');
        if (!gradeCell) continue;

        const cleanGradeText = gradeCell.textContent.replace(/\([^)]*\)/g, '');
        const m = cleanGradeText.match(scoreRx);

        if (m) {
          const earned = parseFloat(m.at(1));
          const possible = parseFloat(m.at(2));
          if (possible > 0 || earned > 0) {
            assignments.push({
              id: `sgy-${Date.now()}-${idx}-${rIdx}`,
              name: aTitle.slice(0, 75),
              category: currentCat,
              earned,
              possible,
              date,
            });
          }
        } else {
          const letterMatch = cleanGradeText.match(/\b([A-DF][+-]?)\b/);
          if (letterMatch) {
            letterItems.push({
              id: `sgy-${Date.now()}-${idx}-${rIdx}`,
              name: aTitle.slice(0, 75),
              category: currentCat,
              letter: letterMatch.at(1),
              date,
            });
          }
        }
      }

      for (const li of letterItems) {
        const catItems = assignments.filter((a) => a.category === li.category);
        const knownEarned = catItems.reduce((s, a) => s + a.earned, 0);
        const knownPossible = catItems.reduce((s, a) => s + a.possible, 0);
        const targetPct = catOfficialPct[li.category];

        const inferredPossible =
          catItems.length > 0 ? Math.max(...catItems.map((a) => a.possible)) : 100;
        let inferredEarned = inferredPossible * 0.65;

        if (typeof targetPct === 'number' && inferredPossible > 0) {
          const rawNeeded = (targetPct / 100) * (knownPossible + inferredPossible) - knownEarned;
          inferredEarned = Math.max(0, Number(rawNeeded.toFixed(1)));
        }

        assignments.push({
          id: li.id,
          name: li.name,
          category: li.category,
          earned: inferredEarned,
          possible: inferredPossible,
          date: li.date,
        });
      }

      courses.push({
        id: `sgy-c-${Date.now()}-${idx}`,
        name,
        platform: 'Schoology',
        credits: 1,
        rigor: detectRigor(name),
        officialPercentage,
        categories: finalCategories,
        assignments,
      });
    }

        try {
      const cRes = await fetch('/courses', { credentials: 'include' });
      if (cRes.ok) {
        const cHtml = await cRes.text();
        const cDoc = new DOMParser().parseFromString(cHtml, 'text/html');
        const seenNames = new Set(courses.map((c) => c.name.toLowerCase()));

        const selectors = [
          '.sgy-card-context',
          '.course-title',
          '.my-courses-item-list .course-item',
          '.active-courses-list li',
          'a[href*="/course/"]',
        ];

        cDoc.querySelectorAll(selectors.join(', ')).forEach((el, cIdx) => {
          const raw = el.textContent.split(':').at(0).replace(/\s+/g, ' ').trim();
          if (!raw || raw.length < 4 || raw.length > 65) return;
          if (/tutorial|advisee|advisory|counseling|hub|my courses|see all|archived|reorder|join a course/i.test(raw)) return;
          if (!seenNames.has(raw.toLowerCase())) {
            seenNames.add(raw.toLowerCase());
            courses.push({
              id: `sgy-ungraded-${Date.now()}-${cIdx}`,
              name: raw,
              platform: 'Schoology',
              credits: 1,
              rigor: detectRigor(raw),
              officialPercentage: undefined,
              categories: [],
              assignments: [],
            });
          }
        });
      }
    } catch {
      // ignore
    }


    return courses;
  }

  function scrapeUniversalPage() {
    const scoreRx = /(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/;
    const pctRx = /(\d+(?:\.\d+)?)%/;

    const assignments = [];
    const lines = document.body.innerText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    for (let i = 0; i < lines.length; i++) {
      const m = lines.at(i).match(scoreRx);
      if (m) {
        const earned = parseFloat(m.at(1));
        const possible = parseFloat(m.at(2));
        let title = lines.at(i).replace(scoreRx, '').replace(/[-–|:]/g, '').trim();
        if (title.length < 2 && i > 0) title = lines.at(i - 1);
        if (title && (possible > 0 || earned > 0)) {
          assignments.push({
            id: `uni-${Date.now()}-${i}`,
            name: title.slice(0, 75),
            category: 'General',
            earned,
            possible,
          });
        }
      }
    }

    const headerPct = document.body.innerText.slice(0, 1200).match(pctRx);
    const officialPercentage =
      assignments.length === 0 && headerPct ? parseFloat(headerPct.at(1)) : undefined;

    if (assignments.length > 0 || officialPercentage !== undefined) {
      const rawTitle =
        document.querySelector('h1, h2, .course-title, .class-name')?.textContent.trim() ||
        document.title.split('|').at(0).split('-').at(0).trim() ||
        `${platform} Course`;

      return [
        {
          id: `uni-c-${Date.now()}`,
          name: rawTitle.slice(0, 60),
          platform,
          credits: 1,
          rigor: detectRigor(rawTitle),
          officialPercentage,
          categories: [],
          assignments,
        },
      ];
    }

    return [];
  }

  btn.onclick = async () => {
    btn.innerText = 'Syncing grades...';
    try {
      let courses = [];
      if (platform === 'Canvas') {
        courses = await scrapeCanvas();
      } else if (platform === 'Schoology') {
        courses = await scrapeSchoology();
      } else {
        courses = scrapeUniversalPage();
      }

      if (courses.length === 0) {
        alert(
          `GradeHub: Open your ${platform} grades or assignments page showing scores first, then click Sync!`
        );
        btn.innerText = '⚡ Sync to GradeHub';
        return;
      }

      const appWindow = window.open(APP_URL, '_blank');
      const timer = setInterval(() => {
        if (!appWindow || appWindow.closed) {
          clearInterval(timer);
          return;
        }
        appWindow.postMessage({ type: 'GRADEHUB_SYNC', courses }, '*');
      }, 300);

      window.addEventListener(
        'message',
        (ev) => {
          if (ev.data?.type === 'GRADEHUB_ACK') {
            clearInterval(timer);
          }
        },
        { once: true }
      );

      setTimeout(() => clearInterval(timer), 10000);
      btn.innerText = '✓ Synced!';
      setTimeout(() => (btn.innerText = '⚡ Sync to GradeHub'), 2500);
    } catch {
      alert('Error syncing grades. Make sure you are logged in.');
      btn.innerText = '⚡ Sync to GradeHub';
    }
  };

  document.body.appendChild(btn);
})();
