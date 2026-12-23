import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';

const SEVERITY_CONFIG = {
  critical: {
    icon: AlertCircle,
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    accent: 'from-rose-500 to-pink-500',
    dot: 'bg-rose-500',
    label: 'Critical',
  },
  warning: {
    icon: AlertTriangle,
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    accent: 'from-amber-400 to-orange-500',
    dot: 'bg-amber-500',
    label: 'Warning',
  },
  info: {
    icon: Info,
    badge: 'bg-purple-50 text-purple-700 border-purple-200',
    accent: 'from-purple-500 to-fuchsia-500',
    dot: 'bg-purple-500',
    label: 'Note',
  },
};

export default function DataQualityPanel({ issues, healthScore, rawCount, cleanCount }) {
  const [filter, setFilter] = useState('all');

  const counts = useMemo(
    () => ({
      all: issues.length,
      critical: issues.filter((i) => i.severity === 'critical').length,
      warning: issues.filter((i) => i.severity === 'warning').length,
      info: issues.filter((i) => i.severity === 'info').length,
    }),
    [issues]
  );

  const visible = useMemo(
    () => (filter === 'all' ? issues : issues.filter((i) => i.severity === filter)),
    [issues, filter]
  );

  const scoreColor =
    healthScore >= 80
      ? 'text-emerald-600'
      : healthScore >= 55
        ? 'text-amber-600'
        : 'text-rose-600';

  const barGradient =
    healthScore >= 80
      ? 'from-emerald-500 to-teal-400'
      : healthScore >= 55
        ? 'from-amber-500 to-orange-400'
        : 'from-rose-500 to-pink-500';

  const filterButtons = [
    { key: 'all', label: 'All findings', count: counts.all },
    { key: 'critical', label: 'Critical', count: counts.critical },
    { key: 'warning', label: 'Warning', count: counts.warning },
    { key: 'info', label: 'Notes', count: counts.info },
  ];

  return (
    <section id="data-quality" className="scroll-mt-20">
      <div className="rounded-3xl border border-purple-200/70 bg-white/90 backdrop-blur-sm p-5 sm:p-8 shadow-lg shadow-purple-900/5">
        {/* Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-6 border-b border-purple-100">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-purple-700 mb-1">
              Data Audit & Transparency
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-slate-900 tracking-tight">
              What was hidden in the raw filings
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 max-w-2xl leading-relaxed">
              Every anomaly detected automatically across{' '}
              <strong className="font-semibold text-slate-900">{rawCount} raw entries</strong> (
              <strong className="font-semibold text-slate-900">{cleanCount} after deduplication</strong>
              ) — paired with the exact decision we made to handle it.
            </p>
          </div>

          {/* Data Health Score Card */}
          <div className="shrink-0 rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-50 to-purple-50/50 p-4 min-w-[210px]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className={`h-5 w-5 ${scoreColor}`} />
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Data Health
                </span>
              </div>
              <span className={`text-xl font-bold tabular-nums ${scoreColor}`}>
                {healthScore}
                <span className="text-xs font-medium text-slate-400">/100</span>
              </span>
            </div>
            <div className="mt-2.5 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${barGradient} transition-all duration-500`}
                style={{ width: `${healthScore}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-slate-500 tabular-nums">
              {counts.critical} critical · {counts.warning} warning · {counts.info} note
            </p>
          </div>
        </div>

        {/* Interactive Filter Pills */}
        {issues.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {filterButtons.map((btn) => {
              const active = filter === btn.key;
              return (
                <button
                  key={btn.key}
                  onClick={() => setFilter(btn.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? 'btn-electric'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-purple-300 hover:text-purple-800'
                  }`}
                >
                  {btn.label}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                      active ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {btn.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Cards Grid */}
        {issues.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <p className="text-sm font-medium text-emerald-900">
              No anomalies detected. All dates, units, IDs, and filing sequences look clean.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            {visible.map((issue) => {
              const cfg = SEVERITY_CONFIG[issue.severity] || SEVERITY_CONFIG.info;
              const Icon = cfg.icon;
              return (
                <article
                  key={issue.id}
                  className="group relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm hover:shadow-md hover:border-purple-200 transition-all flex flex-col"
                >
                  {/* Top gradient accent strip */}
                  <div
                    className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${cfg.accent}`}
                  />

                  <div className="flex items-start justify-between gap-3 mt-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cfg.badge}`}
                      >
                        <Icon className="h-3 w-3" />
                        {cfg.label}
                      </span>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {issue.category}
                      </span>
                    </div>
                    {issue.filingIds?.length > 0 && (
                      <div className="flex items-center gap-1 shrink-0">
                        {issue.filingIds.map((fid) => (
                          <span
                            key={fid}
                            className="font-mono text-[10px] font-semibold bg-purple-50 text-purple-800 border border-purple-100 px-2 py-0.5 rounded-md"
                          >
                            {fid}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <h3 className="mt-3 text-[15px] font-semibold text-slate-900 leading-snug">
                    {issue.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed flex-1">
                    {issue.summary}
                  </p>

                  <div className="mt-4 rounded-xl bg-gradient-to-r from-purple-50/70 to-pink-50/50 border border-purple-100 px-3.5 py-2.5">
                    <p className="text-[10px] font-bold text-purple-900 uppercase tracking-wider flex items-center gap-1">
                      <ArrowRight className="h-3 w-3 text-pink-600" />
                      How we handled it
                    </p>
                    <p className="mt-1 text-xs text-slate-700 leading-relaxed">
                      {issue.handling}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
