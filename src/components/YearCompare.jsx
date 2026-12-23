import React, { useMemo, useState } from 'react';
import { ArrowRight, TrendingUp, TrendingDown, GitCompareArrows } from 'lucide-react';
import { formatINR } from '../utils/analyzeFilings';

export default function YearCompare({ activeAccounts, displayUnit, applyUnitCorrection }) {
  const years = useMemo(() => activeAccounts.map((a) => a.fy), [activeAccounts]);
  const [fromFy, setFromFy] = useState(years[0] || '');
  const [toFy, setToFy] = useState(years[years.length - 1] || '');

  const fromAcc = activeAccounts.find((a) => a.fy === fromFy) || activeAccounts[0];
  const toAcc = activeAccounts.find((a) => a.fy === toFy) || activeAccounts[activeAccounts.length - 1];

  if (!fromAcc || !toAcc || activeAccounts.length < 2) return null;

  const getRev = (a) => (applyUnitCorrection ? a.revenueLakhs : a.asFiledRevenueLakhs);
  const getProf = (a) => (applyUnitCorrection ? a.profitLakhs : a.asFiledProfitLakhs);

  const r1 = getRev(fromAcc);
  const r2 = getRev(toAcc);
  const p1 = getProf(fromAcc);
  const p2 = getProf(toAcc);

  const revDelta = r2 - r1;
  const revPct = r1 > 0 ? ((r2 - r1) / r1) * 100 : null;
  const profDelta = p2 - p1;
  const m1 = r1 > 0 ? (p1 / r1) * 100 : 0;
  const m2 = r2 > 0 ? (p2 / r2) * 100 : 0;
  const marginShift = m2 - m1;

  return (
    <div className="mt-6 rounded-2xl border border-purple-200/80 bg-gradient-to-br from-purple-50/70 via-white to-pink-50/60 p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-100 text-purple-700">
            <GitCompareArrows className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-purple-900">
              Compare any two years
            </h3>
            <p className="text-[11px] text-slate-600">
              Instant delta check for board meetings & CA reviews
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={fromAcc.fy}
            onChange={(e) => setFromFy(e.target.value)}
            className="rounded-full border border-purple-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-100"
          >
            {years.map((y) => (
              <option key={`from-${y}`} value={y}>
                FY {y}
              </option>
            ))}
          </select>
          <ArrowRight className="h-3.5 w-3.5 text-purple-500 shrink-0" />
          <select
            value={toAcc.fy}
            onChange={(e) => setToFy(e.target.value)}
            className="rounded-full border border-purple-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-100"
          >
            {years.map((y) => (
              <option key={`to-${y}`} value={y}>
                FY {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
          <p className="text-[11px] font-medium text-slate-500">Revenue change</p>
          <p
            className={`mt-1 text-lg font-bold tabular-nums flex items-center gap-1 ${
              revDelta >= 0 ? 'text-emerald-700' : 'text-rose-600'
            }`}
          >
            {revDelta >= 0 ? (
              <TrendingUp className="h-4 w-4 shrink-0" />
            ) : (
              <TrendingDown className="h-4 w-4 shrink-0" />
            )}
            {formatINR(revDelta, displayUnit, { showPlus: true })}
          </p>
          {revPct !== null && (
            <p className="mt-0.5 text-[11px] text-slate-600 tabular-nums">
              {revPct >= 0 ? '+' : ''}
              {revPct.toFixed(1)}% ({formatINR(r1, displayUnit)} → {formatINR(r2, displayUnit)})
            </p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
          <p className="text-[11px] font-medium text-slate-500">Net profit change</p>
          <p
            className={`mt-1 text-lg font-bold tabular-nums flex items-center gap-1 ${
              profDelta >= 0 ? 'text-emerald-700' : 'text-rose-600'
            }`}
          >
            {profDelta >= 0 ? (
              <TrendingUp className="h-4 w-4 shrink-0" />
            ) : (
              <TrendingDown className="h-4 w-4 shrink-0" />
            )}
            {formatINR(profDelta, displayUnit, { showPlus: true })}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-600 tabular-nums">
            {formatINR(p1, displayUnit)} → {formatINR(p2, displayUnit)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
          <p className="text-[11px] font-medium text-slate-500">Net margin shift</p>
          <p
            className={`mt-1 text-lg font-bold tabular-nums ${
              marginShift >= 0 ? 'text-purple-700' : 'text-rose-600'
            }`}
          >
            {marginShift >= 0 ? '+' : ''}
            {marginShift.toFixed(1)} pp
          </p>
          <p className="mt-0.5 text-[11px] text-slate-600 tabular-nums">
            {m1.toFixed(1)}% → {m2.toFixed(1)}%
          </p>
        </div>
      </div>
    </div>
  );
}
