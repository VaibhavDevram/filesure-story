import React from 'react';
import {
  Building2,
  TrendingUp,
  TrendingDown,
  Users,
  Landmark,
  AlertTriangle,
  FileEdit,
  CalendarOff,
  Coins,
} from 'lucide-react';
import { formatINR } from '../utils/analyzeFilings';

export default function TimelineSection({
  financialSeries,
  corporateEvents,
  shareholdersByFy,
  displayUnit,
  applyUnitCorrection,
}) {
  // Merge financial years and corporate events into a chronological chapter list
  const yearMap = new Map();

  const ensureYear = (yr) => {
    if (!yearMap.has(yr)) {
      yearMap.set(yr, { year: yr, financial: null, events: [] });
    }
    return yearMap.get(yr);
  };

  for (const item of financialSeries) {
    if (item.startYear) {
      ensureYear(item.startYear).financial = item;
    }
  }

  for (const ev of corporateEvents) {
    if (ev.date) {
      const y = Number(ev.date.slice(0, 4));
      if (!Number.isNaN(y)) {
        ensureYear(y).events.push(ev);
      }
    }
  }

  const chapters = Array.from(yearMap.values()).sort((a, b) => a.year - b.year);

  const eventIcon = (type) => {
    switch (type) {
      case 'incorporation':
        return Building2;
      case 'equity':
        return Coins;
      case 'leadership':
        return Users;
      case 'debt':
        return Landmark;
      default:
        return FileEdit;
    }
  };

  return (
    <section id="timeline" className="scroll-mt-20">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 mb-1">
          The Story, Year by Year
        </p>
        <h2 className="font-serif text-2xl sm:text-3xl font-medium text-ink-900 tracking-tight">
          From founding day to scale
        </h2>
        <p className="mt-1 text-sm text-ink-500 max-w-2xl">
          Financial results paired with board changes, capital raises, debt filings, and gaps —
          laid out in plain English.
        </p>
      </div>

      <div className="relative pl-6 sm:pl-8 border-l-2 border-purple-300/80 space-y-6">
        {chapters.map((chapter) => {
          const fin = chapter.financial;
          const isMissing = fin?.isMissing;
          const rev = fin
            ? applyUnitCorrection
              ? fin.revenueLakhs
              : fin.asFiledRevenueLakhs
            : null;
          const prof = fin
            ? applyUnitCorrection
              ? fin.profitLakhs
              : fin.asFiledProfitLakhs
            : null;
          const shCount = fin ? shareholdersByFy.get(fin.fy) : null;

          return (
            <div key={chapter.year} className="relative">
              {/* Timeline dot */}
              <span
                className={`absolute -left-[31px] sm:-left-[39px] top-1.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white shadow-sm ${
                  isMissing
                    ? 'bg-amber-400'
                    : prof !== null && prof < 0
                      ? 'bg-rose-500'
                      : fin
                        ? 'bg-brand-600'
                        : 'bg-slate-400'
                }`}
              />

              <div
                className={`rounded-2xl border p-4 sm:p-5 transition-all ${
                  isMissing
                    ? 'border-dashed border-amber-300 bg-amber-50/50'
                    : 'border-slate-200 bg-white shadow-sm hover:shadow-md'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-mono text-sm font-semibold text-ink-900 bg-slate-100 px-2.5 py-0.5 rounded-md">
                      {fin ? `FY ${fin.fy}` : String(chapter.year)}
                    </span>
                    {isMissing && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                        <CalendarOff className="h-3 w-3" />
                        Accounts Missing
                      </span>
                    )}
                    {fin?.isRevised && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 border border-brand-200 px-2 py-0.5 text-[11px] font-medium text-brand-700">
                        Revised ({fin.id})
                      </span>
                    )}
                    {fin?.unitMismatch && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                        <AlertTriangle className="h-3 w-3" />
                        {applyUnitCorrection ? 'Unit adjusted to Cr' : 'Raw unit: lakhs'}
                      </span>
                    )}
                    {typeof shCount === 'number' && (
                      <span className="text-xs text-ink-500">
                        {shCount} shareholder{shCount === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>

                  {fin && !isMissing && (
                    <span className="text-[11px] text-ink-500 font-mono">
                      Filed {fin.filedDisplay}
                    </span>
                  )}
                </div>

                {/* Financial snapshot */}
                {isMissing && (
                  <p className="text-xs text-amber-800 leading-relaxed">
                    No annual accounts filing is present for FY {fin.fy}. We keep this gap visible
                    rather than pretending FY 2019-20 flowed straight into FY 2021-22.
                  </p>
                )}

                {fin && !isMissing && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-2">
                    <div className="rounded-xl bg-slate-50 px-3 py-2">
                      <p className="text-[11px] text-ink-500">Revenue</p>
                      <p className="text-base font-semibold text-ink-900 tabular-nums">
                        {formatINR(rev, displayUnit)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 px-3 py-2">
                      <p className="text-[11px] text-ink-500">Net Profit</p>
                      <p
                        className={`text-base font-semibold tabular-nums flex items-center gap-1 ${
                          prof < 0 ? 'text-rose-600' : 'text-emerald-600'
                        }`}
                      >
                        {prof < 0 ? (
                          <TrendingDown className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <TrendingUp className="h-3.5 w-3.5 shrink-0" />
                        )}
                        {formatINR(prof, displayUnit)}
                      </p>
                    </div>
                    <div className="col-span-2 sm:col-span-1 rounded-xl bg-slate-50 px-3 py-2">
                      <p className="text-[11px] text-ink-500">Source unit</p>
                      <p className="text-xs font-medium text-ink-700 mt-1">
                        {fin.originalRevenue} {fin.originalUnit}
                        {fin.unitMismatch && applyUnitCorrection ? ' → Cr*' : ''}
                      </p>
                    </div>
                  </div>
                )}

                {/* Corporate events inside this year */}
                {chapter.events.length > 0 && (
                  <div className={`${fin ? 'mt-3 pt-3 border-t border-slate-100' : ''} space-y-2`}>
                    {chapter.events.map((ev) => {
                      const Icon = eventIcon(ev.type);
                      return (
                        <div
                          key={`${ev.id}-${ev.type}`}
                          className={`flex items-start gap-2.5 rounded-xl px-3 py-2 text-xs ${
                            ev.flagged
                              ? 'bg-rose-50 border border-rose-200/80'
                              : 'bg-slate-50/70'
                          }`}
                        >
                          <Icon
                            className={`h-4 w-4 shrink-0 mt-0.5 ${
                              ev.flagged ? 'text-rose-600' : 'text-brand-600'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span
                                className={`font-semibold ${
                                  ev.flagged ? 'text-rose-800' : 'text-ink-900'
                                }`}
                              >
                                {ev.title}
                              </span>
                              <span className="font-mono text-[11px] text-ink-500">
                                {ev.displayDate} · {ev.id}
                              </span>
                            </div>
                            <p
                              className={`mt-0.5 ${
                                ev.flagged ? 'text-rose-700' : 'text-ink-500'
                              }`}
                            >
                              {ev.detail}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
