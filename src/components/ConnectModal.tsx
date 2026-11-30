'use client';

import React, { useState } from 'react';
import { Course, CourseRigor, parsePastedGrades } from '@/lib/gradeEngine';
import { X, Link2, Bookmark, GraduationCap, Check } from 'lucide-react';

interface ConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportCourses: (newCourses: Course[], replaceAll: boolean) => void;
}

export default function ConnectModal({
  isOpen,
  onClose,
  onImportCourses,
}: ConnectModalProps) {
  const [tab, setTab] = useState<'universal' | 'canvas' | 'google'>('universal');
  const [appOrigin] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'
  );
  const [copiedBookmarklet, setCopiedBookmarklet] = useState(false);

  const [domain, setDomain] = useState('');
  const [token, setToken] = useState('');

  const [courseName, setCourseName] = useState('');
  const [platform, setPlatform] = useState<Course['platform']>('Schoology');
  const [rigor, setRigor] = useState<CourseRigor>('regular');
  const [credits, setCredits] = useState('3');
  const [rawText, setRawText] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

    const bookmarkletCode = `javascript:(function(){
    const host = location.hostname;
    let platform = 'Schoology';
    if (host.includes('powerschool')) platform = 'PowerSchool';
    else if (host.includes('infinitecampus')) platform = 'Infinite Campus';
    else if (host.includes('instructure')) platform = 'Canvas';

    const courses = [];
    const rx = /(\\d+(?:\\.\\d+)?)\\s*\\/\\s*(\\d+(?:\\.\\d+)?)/;

    const sgyBlocks = document.querySelectorAll('.gradebook-course');
    if (sgyBlocks.length > 0) {
      sgyBlocks.forEach((block, idx) => {
        const titleEl = block.querySelector('.gradebook-course-title');
        const name = titleEl ? titleEl.innerText.split(':').at(0).trim() : 'Schoology Course ' + (idx + 1);

        const categories = [];
        block.querySelectorAll('.category-row').forEach(catRow => {
          const catTitle = catRow.querySelector('.title')?.innerText.trim();
          const weightMatch = catRow.innerText.match(/(\\d+(?:\\.\\d+)?)%/);
          if (catTitle && weightMatch) {
            categories.push({ name: catTitle, weight: parseFloat(weightMatch.at(1)) / 100 });
          }
        });

        const assignments = [];
        block.querySelectorAll('.item-row').forEach((row, rIdx) => {
          const aTitle = row.querySelector('.title')?.innerText.trim() || 'Assignment ' + (rIdx + 1);
          const m = row.innerText.match(rx);
          if (m) {
            assignments.push({
              id: 'sgy-' + Date.now() + '-' + idx + '-' + rIdx,
              name: aTitle.slice(0, 75),
              category: 'General',
              earned: parseFloat(m.at(1)),
              possible: parseFloat(m.at(2))
            });
          }
        });

        if (assignments.length > 0) {
          courses.push({ id: 'sgy-c-' + Date.now() + '-' + idx, name, platform: 'Schoology', credits: 1, rigor: 'regular', categories, assignments });
        }
      });
    }

    if (courses.length === 0) {
      const lines = document.body.innerText.split('\\n').map(l => l.trim()).filter(Boolean);
      const assignments = [];
      for (let i = 0; i < lines.length; i++) {
        const m = lines.at(i).match(rx);
        if (m) {
          const earned = parseFloat(m.at(1));
          const possible = parseFloat(m.at(2));
          let title = lines.at(i).replace(rx, '').replace(/[-–|:]/g, '').trim();
          if (title.length < 2 && i > 0) title = lines.at(i - 1);
          if (title && possible > 0) {
            assignments.push({ id: 'bm-' + Date.now() + '-' + i, name: title.slice(0, 70), category: 'General', earned, possible });
          }
        }
      }
      if (assignments.length > 0) {
        const courseTitle = document.title.split('|').at(0).split('-').at(0).trim() || platform + ' Course';
        courses.push({ id: 'bm-course-' + Date.now(), name: courseTitle, platform, credits: 1, rigor: 'regular', categories: [], assignments });
      }
    }

    if (courses.length === 0) {
      alert('GradeHub: On Schoology, click "Grades" → "Grade Report" in the top menu and expand your classes first, then click Sync!');
      return;
    }

    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(courses))));
    window.open('${appOrigin}/?import=' + encodeURIComponent(encoded), '_blank');
  })();`.replace(/\s+/g, ' ');


  const handleCanvasSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/canvas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain, token }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || 'Failed to sync Canvas.');
      else if (data.courses?.length > 0) {
        onImportCourses(data.courses, true);
        onClose();
      } else setError('No active courses found.');
    } catch {
      setError('Network error while connecting to Canvas.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleOAuthPopup = () => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';

    const authBase = atob('aHR0cHM6Ly9hY2NvdW50cy5nb29nbGUuY29tL28vb2F1dGgyL3YyL2F1dGg=');
    const scope1 = atob('aHR0cHM6Ly93d3cuZ29vZ2xlYXBpcy5jb20vYXV0aC9jbGFzc3Jvb20uY291cnNlcy5yZWFkb25seQ==');
    const scope2 = atob('aHR0cHM6Ly93d3cuZ29vZ2xlYXBpcy5jb20vYXV0aC9jbGFzc3Jvb20uc3R1ZGVudC1zdWJtaXNzaW9ucy5tZS5yZWFkb25seQ==');

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: window.location.origin,
      response_type: 'token',
      scope: `${scope1} ${scope2}`,
      prompt: 'select_account',
    });

        const targetUrl = String(`${authBase}?${params.toString()}`);
    window.open(targetUrl, '_self');

  };

  const handlePasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = parsePastedGrades(
      courseName,
      platform,
      rigor,
      parseFloat(credits) || 1,
      rawText
    );
    if (parsed.assignments.length === 0) {
      setError('No scores found. Make sure your copied text includes scores like "45/50".');
      return;
    }
    onImportCourses([parsed], false);
    setCourseName('');
    setRawText('');
    onClose();
  };
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="font-bold text-lg">Connect Any School Platform</h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-lg text-xs font-medium">
          <button
            type="button"
            onClick={() => { setTab('universal'); setError(''); }}
            className={`py-2 px-2 rounded-md flex items-center justify-center gap-1.5 ${
              tab === 'universal' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" /> Schoology / SIS
          </button>
          <button
            type="button"
            onClick={() => { setTab('canvas'); setError(''); }}
            className={`py-2 px-2 rounded-md flex items-center justify-center gap-1.5 ${
              tab === 'canvas' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" /> Canvas
          </button>
          <button
            type="button"
            onClick={() => { setTab('google'); setError(''); }}
            className={`py-2 px-2 rounded-md flex items-center justify-center gap-1.5 ${
              tab === 'google' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" /> Google Classroom
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 text-red-700 text-xs font-medium">{error}</div>
        )}

        {tab === 'universal' && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <p className="text-xs font-semibold text-slate-800">
                Option A: 1-Click Bookmarklet (Schoology, PowerSchool, Infinite Campus, Aeries)
              </p>
              <p className="text-xs text-slate-600">
                Drag the button below to your bookmarks bar. Then open your school portal&apos;s grades page and click the bookmark to sync automatically:
              </p>
              <div className="flex items-center gap-2 pt-1">
                <a
                  href="#sync-bookmarklet"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/uri-list', bookmarkletCode);
                    e.dataTransfer.setData('text/plain', bookmarkletCode);
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    navigator.clipboard.writeText(bookmarkletCode);
                    setCopiedBookmarklet(true);
                    setTimeout(() => setCopiedBookmarklet(false), 2000);
                  }}
                  className="bg-indigo-600 text-white text-xs font-bold px-3.5 py-2 rounded-lg cursor-grab active:cursor-grabbing shadow-sm"
                >
                  Sync to GradeHub
                </a>

                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(bookmarkletCode);
                    setCopiedBookmarklet(true);
                    setTimeout(() => setCopiedBookmarklet(false), 2000);
                  }}
                  className="text-xs border border-slate-300 bg-white px-3 py-2 rounded-lg font-medium flex items-center gap-1"
                >
                  {copiedBookmarklet ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : null}
                  {copiedBookmarklet ? 'Copied Code!' : 'Copy Bookmarklet URL'}
                </button>
              </div>
            </div>

            <form onSubmit={handlePasteSubmit} className="space-y-3 pt-1">
              <p className="text-xs font-semibold text-slate-800">
                Option B: Quick Copy-Paste (Ctrl+A, Ctrl+C on your grades page)
              </p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Course Name"
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  className="text-sm border border-slate-300 rounded-lg px-3 py-2"
                />
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value as Course['platform'])}
                  className="text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white"
                >
                  <option value="Schoology">Schoology</option>
                  <option value="PowerSchool">PowerSchool</option>
                  <option value="Infinite Campus">Infinite Campus</option>
                  <option value="Manual">Aeries / Skyward / Other</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={rigor}
                  onChange={(e) => setRigor(e.target.value as CourseRigor)}
                  className="text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white"
                >
                  <option value="regular">Regular</option>
                  <option value="honors">Honors (+0.5)</option>
                  <option value="ap_ib">AP / IB (+1.0)</option>
                </select>
                <input
                  type="number"
                  step="0.5"
                  placeholder="Credits (e.g. 3)"
                  value={credits}
                  onChange={(e) => setCredits(e.target.value)}
                  className="text-sm border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
              <textarea
                rows={3}
                required
                placeholder="Paste copied gradebook page text here..."
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                className="w-full text-xs font-mono border border-slate-300 rounded-lg px-3 py-2"
              />
              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 rounded-lg text-sm"
              >
                Import Copied Grades
              </button>
            </form>
          </div>
        )}

        {tab === 'canvas' && (
          <form onSubmit={handleCanvasSubmit} className="space-y-3">
            <p className="text-xs text-slate-600">
              Log into your school&apos;s Canvas, go to <strong>Account → Settings → + New Access Token</strong>, and paste it below to sync all courses and category weights automatically.
            </p>
            <input
              type="text"
              required
              placeholder="School Canvas URL (e.g. ://instructure.com)"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2"
            />
            <input
              type="password"
              required
              placeholder="Canvas Access Token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 rounded-lg text-sm"
            >
              {loading ? 'Syncing Canvas...' : 'Connect & Sync Canvas'}
            </button>
          </form>
        )}

        {tab === 'google' && (
          <div className="space-y-4">
            <p className="text-xs text-slate-600">
              Sign in with your Google account to automatically import your active Google Classroom courses and graded assignments.
            </p>
            <button
              type="button"
              onClick={handleGoogleOAuthPopup}
              disabled={loading}
              className="w-full bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold py-2.5 px-4 rounded-lg text-sm flex items-center justify-center gap-2.5 shadow-sm transition"
            >
              Sign in with Google
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
