import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
} from 'recharts';
import { ShieldAlert, Info, CheckCircle2, AlertTriangle } from 'lucide-react';

function levelMeta(score) {
  if (score >= 70) return { label: 'High', cls: 'bg-rose-50 text-rose-700 border-rose-200' };
  if (score >= 40) return { label: 'Moderate', cls: 'bg-amber-50 text-amber-700 border-amber-200' };
  return { label: 'Low', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
}

export default function RiskRadar({ analysis }) {
  const categories = useMemo(() => {
    const lossYears = analysis.activeAccounts.filter((a) => a.profitLakhs < 0).length;
    const unitMismatchCount = analysis.activeAccounts.filter((a) => Boolean(a.unitMismatch)).length;
    const dupCount = analysis.issues.filter((i) => i.category === 'Duplicate').length;
    const dateFmtCount = analysis.issues.filter((i) => i.category === 'Format').length;
    const directorChanges = analysis.corporateEvents.filter((e) => e.type === 'leadership').length;
    const loanAnomalies = analysis.chronologyIssues?.size > 0 ? 1 : 0;

    const financialScore = Math.min(100, 15 + lossYears * 22 + unitMismatchCount * 20);
    const complianceScore = Math.min(
      100,
      10 + analysis.missingFys.length * 32 + analysis.missingReturns.length * 8
    );
    const integrityScore = Math.min(
      100,
      10 + dupCount * 25 + dateFmtCount * 15 + unitMismatchCount * 40
    );
    const managementScore = Math.min(100, 15 + directorChanges * 18);
    const loanScore = loanAnomalies > 0 ? 85 : 15;

    return [
      {
        key: 'financial',
        name: 'Financial',
        score: financialScore,
        evidence: [
          `${lossYears} net-loss year${lossYears === 1 ? '' : 's'} recorded in active Accounts.`,
          unitMismatchCount > 0
            ? `FY 2023-24 unit discrepancy (${unitMismatchCount} candidate) affects trend reading until verified.`
            : 'No major unit distortion detected in revenue series.',
        ],
      },
      {
        key: 'compliance',
        name: 'Compliance',
        score: complianceScore,
        evidence: [
          analysis.missingFys.length > 0
            ? `Missing Accounts filing for FY ${analysis.missingFys.join(', ')}.`
            : 'All financial years have Accounts filings present.',
          analysis.missingReturns.length > 0
            ? `Annual returns absent for ${analysis.missingReturns.length} year(s): ${analysis.missingReturns.join(', ')}.`
            : 'Annual returns present for every year.',
        ],
      },
      {
        key: 'integrity',
        name: 'Data Integrity',
        score: integrityScore,
        evidence: [
          dupCount > 0
            ? `${dupCount} duplicate filing ID removed (S1081).`
            : 'No duplicate filing IDs detected.',
          dateFmtCount > 0
            ? `${dateFmtCount} non-ISO date format normalized (DD/MM/YYYY → YYYY-MM-DD).`
            : 'All dates follow ISO YYYY-MM-DD.',
          unitMismatchCount > 0
            ? 'Mixed units plus likely lakhs-vs-crores typo detected on S1239.'
            : 'Currency units are consistent.',
        ],
      },
      {
        key: 'management',
        name: 'Management',
        score: managementScore,
        evidence: [
          `${directorChanges} board transition filing(s) recorded.`,
          `Current recorded board: ${analysis.activeDirectors.join(', ') || 'None'}.`,
        ],
      },
      {
        key: 'loan',
        name: 'Loan',
        score: loanScore,
        evidence: [
          loanAnomalies > 0
            ? 'Loan repayment (S1190, 2019-06-30) precedes registration (S1102, 2020-01-20) — requires verification.'
            : 'No loan chronology anomalies detected.',
        ],
      },
    ];
  }, [analysis]);

  const [selectedKey, setSelectedKey] = useState(categories[0].key);
  const selected = categories.find((c) => c.key === selectedKey) || categories[0];
  const selectedMeta = levelMeta(selected.score);

  return (
    <section id="risk-intelligence" className="scroll-mt-20">
      <div className="rounded-3xl border border-purple-200/70 bg-white/90 backdrop-blur-sm p-5 sm:p-8 shadow-lg shadow-purple-900/5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-purple-700 mb-1">
              Company Risk Intelligence
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-slate-900 tracking-tight">
              Analytical indicator radar
            </h2>
            <p className="mt-1 text-xs text-slate-600 max-w-2xl">
              Click any category to inspect its underlying evidence from the filings.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-600 shrink-0">
            <Info className="h-3.5 w-3.5 text-purple-600" />
            Analytical indicators · Not credit ratings
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Radar Chart */}
          <div className="lg:col-span-6 h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="74%" data={categories}>
                <PolarGrid stroke="#E2E8F0" />
                <PolarAngleAxis
                  dataKey="name"
                  tick={{ fill: '#334155', fontSize: 12, fontWeight: 500 }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 100]}
                  tick={false}
                  axisLine={false}
                />
                <Tooltip
                  formatter={(val) => [`${val} / 100`, 'Indicator score']}
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#E9D5FF',
                    fontSize: '12px',
                  }}
                />
                <Radar
                  name="Risk Indicator"
                  dataKey="score"
                  stroke="#9333EA"
                  strokeWidth={2}
                  fill="#DB2777"
                  fillOpacity={0.22}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Interactive Category Selector + Evidence */}
          <div className="lg:col-span-6 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {categories.map((cat) => {
                const m = levelMeta(cat.score);
                const active = cat.key === selectedKey;
                return (
                  <button
                    key={cat.key}
                    onClick={() => setSelectedKey(cat.key)}
                    className={`rounded-xl border p-2.5 text-left transition-all ${
                      active
                        ? 'border-purple-500 bg-purple-50 shadow-sm ring-1 ring-purple-200'
                        : 'border-slate-200 bg-white hover:border-purple-200'
                    }`}
                  >
                    <p className="text-[11px] font-semibold text-slate-900">{cat.name}</p>
                    <div className="mt-1 flex items-center justify-between gap-1">
                      <span className="text-xs font-bold tabular-nums text-slate-700">
                        {cat.score}
                      </span>
                      <span
                        className={`rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${m.cls}`}
                      >
                        {m.label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <ShieldAlert className="h-4 w-4 text-purple-600" />
                  {selected.name} evidence
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${selectedMeta.cls}`}
                >
                  {selectedMeta.label} ({selected.score}/100)
                </span>
              </div>
              <ul className="space-y-2">
                {selected.evidence.map((line, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed">
                    {selected.score >= 40 ? (
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    )}
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
