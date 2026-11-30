'use client';

import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

interface GradeChartProps {
  history: { label: string; percentage: number; name?: string }[];
}

export default function GradeChart({ history }: GradeChartProps) {
  if (history.length < 2) return null;

  const minVal = Math.min(...history.map((h) => h.percentage));
  const maxVal = Math.max(...history.map((h) => h.percentage));
  const yMin = Math.max(0, Math.floor(minVal - 4));
  const yMax = Math.max(100, Math.ceil(maxVal + 1));

  return (
    <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm">Grade Trajectory Over Time</h3>
        <span className="text-xs text-slate-400">Weighted running class average</span>
      </div>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={history}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} minTickGap={28} />
            <YAxis domain={[yMin, yMax]} tick={{ fontSize: 11 }} unit="%" />
            <Tooltip
              formatter={(value) => [`${value ?? 0}%`, 'Class Grade']}
              labelFormatter={(label, payload) => {
                const itemName = payload?.at(0)?.payload?.name;
                return itemName ? `${label} — ${itemName}` : `${label}`;
              }}
            />
            <Line
              type="monotone"
              dataKey="percentage"
              stroke="var(--accent, #0d9488)"
              strokeWidth={2.5}
              dot={{ r: 2.5 }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}