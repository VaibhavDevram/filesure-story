import React, { useState } from 'react';
import { SlidersHorizontal, RotateCcw, FlaskConical } from 'lucide-react';
import { formatINR } from '../utils/analyzeFilings';

export default function ScenarioSimulator({ latestRevenueLakhs, latestProfitLakhs, lastFy, displayUnit }) {
  const baseMargin =
    latestRevenueLakhs > 0 ? (latestProfitLakhs / latestRevenueLakhs) * 100 : 10;

  const [revGrowthPct, setRevGrowthPct] = useState(20);
  const [targetMarginPct, setTargetMarginPct] = useState(Number(baseMargin.toFixed(1)));

  if (!latestRevenueLakhs || latestRevenueLakhs <= 0) return null;

  const projectedRevenue = latestRevenueLakhs * (1 + revGrowthPct / 100);
  const projectedProfit = projectedRevenue * (targetMarginPct / 100);
  const revDelta = projectedRevenue - latestRevenueLakhs;
  const profDelta = projectedProfit - latestProfitLakhs;

  const maxBar = Math.max(latestRevenueLakhs, projectedRevenue, 1);

  return (
    <section id="simulator" className="scroll-mt-20">
      <div className="rounded-3xl border border-purple-200/70 bg-white/90 backdrop-blur-sm p-5 sm:p-8 shadow-lg shadow-purple-900/5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-pink-600 mb-1 flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              What If? — Scenario Simulator
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-slate-900 tracking-tight">
              Stress-test next year’s outlook
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-[11px] font-semibold text-amber-800">
              <FlaskConical className="h-3 w-3" />
              Hypothetical projection
            </span>
            <button
              onClick={() => {
                setRevGrowthPct(20);
                setTargetMarginPct(Number(baseMargin.toFixed(1)));
              }}
              className="btn-soft inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Sliders */}
          <div className="lg:col-span-5 space-y-5">
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label className="font-semibold text-slate-800">Revenue growth assumption</label>
                <span className="font-mono font-bold text-purple-700 tabular-nums">
                  {revGrowthPct >= 0 ? '+' : ''}
                  {revGrowthPct}%
                </span>
              </div>
              <input
                type="range"
                min={-40}
                max={80}
                step={5}
                value={revGrowthPct}
                onChange={(e) => setRevGrowthPct(Number(e.target.value))}
                className="w-full accent-purple-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500 mt-0.5 tabular-nums">
                <span>-40%</span>
                <span>0%</span>
                <span>+80%</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label className="font-semibold text-slate-800">Target net profit margin</label>
                <span className="font-mono font-bold text-pink-600 tabular-nums">
                  {targetMarginPct.toFixed(1)}%
                </span>
              </div>
              <input
                type="range"
                min={-15}
                max={30}
                step={0.5}
                value={targetMarginPct}
                onChange={(e) => setTargetMarginPct(Number(e.target.value))}
                className="w-full accent-pink-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500 mt-0.5 tabular-nums">
                <span>-15%</span>
                <span>Actual ({baseMargin.toFixed(1)}%)</span>
                <span>30%</span>
              </div>
            </div>
          </div>

          {/* Live Projected Results */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-purple-200/70 bg-gradient-to-br from-purple-50 to-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-purple-800">
                  Projected Revenue
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                  {formatINR(projectedRevenue, displayUnit)}
                </p>
                <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                  {formatINR(revDelta, displayUnit, { showPlus: true })} vs FY {lastFy} actual
                </p>
              </div>

              <div className="rounded-2xl border border-pink-200/70 bg-gradient-to-br from-pink-50 to-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-pink-800">
                  Projected Net Profit
                </p>
                <p
                  className={`mt-1 text-2xl font-bold tabular-nums ${
                    projectedProfit < 0 ? 'text-rose-600' : 'text-emerald-700'
                  }`}
                >
                  {formatINR(projectedProfit, displayUnit)}
                </p>
                <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                  {formatINR(profDelta, displayUnit, { showPlus: true })} vs FY {lastFy} actual
                </p>
              </div>
            </div>

            {/* Clean Visual Comparison Bar */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5 text-xs">
              <div>
                <div className="flex justify-between text-slate-600 mb-1">
                  <span>Actual (FY {lastFy})</span>
                  <span className="font-semibold text-slate-800 tabular-nums">
                    {formatINR(latestRevenueLakhs, displayUnit)}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-slate-700 transition-all duration-300"
                    style={{ width: `${(latestRevenueLakhs / maxBar) * 100}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-slate-600 mb-1">
                  <span>Projected (Hypothetical)</span>
                  <span className="font-semibold text-purple-700 tabular-nums">
                    {formatINR(projectedRevenue, displayUnit)}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-purple-600 to-pink-600 transition-all duration-300"
                    style={{ width: `${(projectedRevenue / maxBar) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
