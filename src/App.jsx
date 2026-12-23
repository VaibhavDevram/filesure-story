import React, { useMemo, useState } from 'react';
import {
  FileText,
  TrendingUp,
  ShieldAlert,
  Database,
  RotateCcw,
  AlertCircle,
  Inbox,
  CheckCircle2,
  Users,
  ArrowUpRight,
  Sparkles,
  Copy,
  Check,
  Printer,
} from 'lucide-react';
import defaultData from './data/filings.json';
import { analyzeFilings, formatINR } from './utils/analyzeFilings';
import FinancialChart from './components/FinancialChart';
import YearCompare from './components/YearCompare';
import RiskRadar from './components/RiskRadar';
import ScenarioSimulator from './components/ScenarioSimulator';
import DataQualityPanel from './components/DataQualityPanel';
import TimelineSection from './components/TimelineSection';
import RawLedger from './components/RawLedger';
import DataInputModal from './components/DataInputModal';

export default function App() {
  const [rawInput, setRawInput] = useState(defaultData);
  const [displayUnit, setDisplayUnit] = useState('crores'); // 'crores' | 'lakhs'
  const [applyUnitCorrection, setApplyUnitCorrection] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const analysis = useMemo(() => analyzeFilings(rawInput), [rawInput]);
  const hasUnitMismatch = useMemo(
    () => analysis.financialSeries?.some((f) => Boolean(f.unitMismatch)),
    [analysis]
  );

  const handleCopySummary = () => {
    if (analysis.status !== 'ok') return;
    const s = analysis.summary;
    const text = [
      `${analysis.company} — FileSure Executive Brief`,
      `• Period: FY ${s.firstFy} to FY ${s.lastFy} (${analysis.cleanCount} verified filings)`,
      `• Latest Revenue: ${formatINR(s.latestRevenueLakhs, displayUnit)} (${s.revenueMultiple ? `${s.revenueMultiple.toFixed(1)}× growth` : '—'}${s.cagr !== null ? `, ${s.cagr.toFixed(1)}% CAGR` : ''})`,
      `• Latest Net Profit: ${formatINR(s.latestProfitLakhs, displayUnit)}${s.latestMargin !== null ? ` (${s.latestMargin.toFixed(1)}% net margin)` : ''}`,
      `• Board: ${analysis.activeDirectors.join(', ') || '—'}`,
      `• Data Audit: ${analysis.issues.length} issue(s) flagged (${s.criticalCount} critical) — Health Score ${s.healthScore}/100`,
    ].join('\n');
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-story-canvas text-ink-900">
      {/* Sticky FileSure Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white shadow-sm">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <span className="font-semibold text-sm tracking-tight text-ink-900">
                FileSure
              </span>
              <span className="hidden sm:inline text-xs text-ink-500 ml-2 border-l border-slate-200 pl-2">
                Company Story
              </span>
            </div>
          </div>

          {analysis.status === 'ok' && (
            <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-ink-500">
              <a href="#financials" className="hover:text-ink-900 transition-colors">
                Revenue & Profit
              </a>
              <a href="#data-quality" className="hover:text-ink-900 transition-colors">
                Data Audit
                {analysis.summary.criticalCount > 0 && (
                  <span className="ml-1.5 inline-flex items-center justify-center rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                    {analysis.summary.criticalCount}
                  </span>
                )}
              </a>
              <a href="#timeline" className="hover:text-ink-900 transition-colors">
                Timeline
              </a>
              <a href="#ledger" className="hover:text-ink-900 transition-colors">
                Raw Ledger
              </a>
            </nav>
          )}

          <button
            onClick={() => setModalOpen(true)}
            className="btn-electric inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold shrink-0"
          >
            <Database className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Test / Load JSON</span>
            <span className="sm:hidden">Data</span>
          </button>
        </div>
      </header>

      <main className="flex-1">
        {/* EMPTY STATE */}
        {analysis.status === 'empty' && (
          <div className="mx-auto max-w-xl px-4 py-24 text-center animate-fade-in-up">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-ink-500 mb-5">
              <Inbox className="h-7 w-7" />
            </div>
            <h1 className="font-serif text-3xl font-medium text-ink-900">
              No filings to tell a story yet
            </h1>
            <p className="mt-2 text-sm text-ink-500 leading-relaxed">
              {analysis.error || 'Upload or paste a company filings JSON file to generate a plain-English report.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => setRawInput(defaultData)}
                className="btn-electric inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Load Tarangini Packaging
              </button>
              <button
                onClick={() => setModalOpen(true)}
                className="btn-soft rounded-full px-5 py-2.5 text-xs font-semibold"
              >
                Paste custom JSON
              </button>
            </div>
          </div>
        )}

        {/* ERROR STATE */}
        {analysis.status === 'error' && (
          <div className="mx-auto max-w-xl px-4 py-24 text-center animate-fade-in-up">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 mb-5">
              <AlertCircle className="h-7 w-7" />
            </div>
            <h1 className="font-serif text-3xl font-medium text-ink-900">
              We couldn’t read that JSON
            </h1>
            <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 font-mono text-xs text-rose-800 text-left break-words">
              {analysis.error}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => setRawInput(defaultData)}
                className="btn-electric inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore sample data
              </button>
              <button
                onClick={() => setModalOpen(true)}
                className="btn-soft rounded-full px-5 py-2.5 text-xs font-semibold"
              >
                Edit JSON input
              </button>
            </div>
          </div>
        )}

        {/* MAIN STORY REPORT */}
        {analysis.status === 'ok' && (
          <>
            {/* Executive Dark Purple-to-Pink Hero with Lightning Effect */}
            <section className="relative overflow-hidden hero-purple-pink text-white border-b border-fuchsia-500/20">
              {/* Subtle animated lightning glow & electric streak */}
              <div className="absolute inset-0 bg-editorial-grid opacity-40 pointer-events-none" />
              <div className="lightning-orb -top-24 -right-16 h-80 w-80 bg-pink-500/40" />
              <div className="lightning-orb -bottom-28 left-12 h-72 w-72 bg-purple-500/35" style={{ animationDelay: '2.2s' }} />
              <div className="lightning-streak" />

              {/* Crisp SVG lightning bolt accent */}
              <svg
                className="pointer-events-none hidden lg:block absolute right-10 top-6 h-56 w-56 text-pink-300/15"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z" />
              </svg>

              <div className="relative mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16">
                <div className="flex flex-wrap items-center gap-2 mb-5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-pink-300/30 backdrop-blur-md px-3 py-1 text-[11px] font-semibold text-pink-100">
                    <CheckCircle2 className="h-3 w-3 text-emerald-300" />
                    {analysis.cleanCount} verified filings · Source audited
                  </span>
                  {analysis.summary.incorporatedDate && (
                    <span className="inline-flex items-center rounded-full bg-white/10 border border-white/15 backdrop-blur-md px-3 py-1 text-[11px] font-medium text-purple-100">
                      Incorporated {analysis.summary.incorporatedDate}
                    </span>
                  )}
                  {analysis.activeDirectors.length > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-md px-3 py-1 text-[11px] font-medium text-purple-100">
                      <Users className="h-3 w-3 text-pink-200" />
                      Board: {analysis.activeDirectors.join(', ')}
                    </span>
                  )}
                </div>

                <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-medium tracking-tight text-white leading-[1.08] max-w-4xl">
                  {analysis.company}
                </h1>

                <p className="mt-4 text-base sm:text-lg text-purple-100/90 leading-relaxed max-w-3xl">
                  Between{' '}
                  <strong className="font-semibold text-white">
                    FY {analysis.summary.firstFy}
                  </strong>{' '}
                  and{' '}
                  <strong className="font-semibold text-white">
                    FY {analysis.summary.lastFy}
                  </strong>
                  , revenue grew{' '}
                  {analysis.summary.revenueMultiple ? (
                    <strong className="font-semibold text-pink-200">
                      {analysis.summary.revenueMultiple.toFixed(1)}×
                    </strong>
                  ) : (
                    'substantially'
                  )}{' '}
                  to{' '}
                  <strong className="font-semibold text-white">
                    {formatINR(analysis.summary.latestRevenueLakhs, displayUnit)}
                  </strong>{' '}
                  with{' '}
                  <strong className="font-semibold text-emerald-300">
                    {formatINR(analysis.summary.latestProfitLakhs, displayUnit)}
                  </strong>{' '}
                  in net profit. Along the way, we automatically caught{' '}
                  <strong className="font-semibold text-pink-200">
                    {analysis.issues.length} data issue{analysis.issues.length === 1 ? '' : 's'}
                  </strong>{' '}
                  hidden inside the raw filings so nothing misleads you.
                </p>

                <div className="no-print mt-6 flex flex-wrap items-center gap-3">
                  <button
                    onClick={handleCopySummary}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 hover:bg-white/25 backdrop-blur-md px-4 py-2 text-xs font-semibold text-white transition-all active:scale-95"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-300" />
                        Brief copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy executive brief
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 hover:bg-white/25 backdrop-blur-md px-4 py-2 text-xs font-semibold text-white transition-all active:scale-95"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Export PDF
                  </button>
                  <a
                    href="#data-quality"
                    className="inline-flex items-center gap-1.5 rounded-full border border-pink-300/35 bg-pink-500/20 hover:bg-pink-500/30 backdrop-blur-md px-4 py-2 text-xs font-semibold text-pink-100 transition-all"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Jump to {analysis.issues.length} data findings
                  </a>
                </div>

                {/* Glassmorphic KPI Strip */}
                <div className="mt-9 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <div className="rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md p-4 sm:p-5 shadow-lg hover:bg-white/15 hover:border-pink-300/40 transition-all">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-purple-200/90">
                      Revenue (FY {analysis.summary.lastFy})
                    </p>
                    <p className="mt-2 text-2xl sm:text-3xl font-bold text-white tabular-nums tracking-tight">
                      {formatINR(analysis.summary.latestRevenueLakhs, displayUnit)}
                    </p>
                    {analysis.summary.cagr !== null && (
                      <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-300">
                        <ArrowUpRight className="h-3.5 w-3.5" />
                        {analysis.summary.cagr.toFixed(1)}% CAGR
                      </p>
                    )}
                  </div>

                  <div className="rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md p-4 sm:p-5 shadow-lg hover:bg-white/15 hover:border-pink-300/40 transition-all">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-purple-200/90">
                      Net Profit (FY {analysis.summary.lastFy})
                    </p>
                    <p
                      className={`mt-2 text-2xl sm:text-3xl font-bold tabular-nums tracking-tight ${
                        (analysis.summary.latestProfitLakhs || 0) < 0
                          ? 'text-rose-300'
                          : 'text-emerald-300'
                      }`}
                    >
                      {formatINR(analysis.summary.latestProfitLakhs, displayUnit)}
                    </p>
                    {analysis.summary.latestMargin !== null && (
                      <p className="mt-1 text-xs font-medium text-purple-200/80 tabular-nums">
                        {analysis.summary.latestMargin.toFixed(1)}% net margin
                      </p>
                    )}
                  </div>

                  <div className="rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md p-4 sm:p-5 shadow-lg hover:bg-white/15 hover:border-pink-300/40 transition-all">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-purple-200/90">
                      Growth Multiple
                    </p>
                    <p className="mt-2 text-2xl sm:text-3xl font-bold text-white tabular-nums tracking-tight">
                      {analysis.summary.revenueMultiple
                        ? `${analysis.summary.revenueMultiple.toFixed(1)}×`
                        : '—'}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-pink-200">
                      <TrendingUp className="h-3.5 w-3.5" />
                      Over {analysis.summary.yearsSpan || '—'} years
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md p-4 sm:p-5 shadow-lg hover:bg-white/15 hover:border-pink-300/40 transition-all">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-purple-200/90">
                      Data Issues Flagged
                    </p>
                    <p className="mt-2 text-2xl sm:text-3xl font-bold text-white tabular-nums tracking-tight">
                      {analysis.issues.length}
                    </p>
                    <a
                      href="#data-quality"
                      className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-pink-200 hover:text-white transition-colors"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      {analysis.summary.criticalCount} critical · View audit
                    </a>
                  </div>
                </div>
              </div>
            </section>

            {/* Content Body */}
            <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-12 space-y-12 sm:space-y-16">
              {/* FINANCIAL CHART SECTION */}
              <section id="financials" className="scroll-mt-20">
                <div className="rounded-3xl border border-purple-200/70 bg-white/90 backdrop-blur-sm p-5 sm:p-8 shadow-lg shadow-purple-900/5 ring-1 ring-white/80">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 mb-1">
                        Financial Performance
                      </p>
                      <h2 className="font-serif text-2xl font-medium text-ink-900 tracking-tight">
                        Revenue & net profit trajectory
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {hasUnitMismatch && (
                        <div className="inline-flex rounded-xl border border-amber-200 bg-amber-50 p-1 text-xs">
                          <button
                            onClick={() => setApplyUnitCorrection(true)}
                            className={`rounded-lg px-2.5 py-1 font-medium transition-all ${
                              applyUnitCorrection
                                ? 'bg-white text-amber-800 shadow-sm'
                                : 'text-amber-700/80 hover:text-amber-900'
                            }`}
                          >
                            Unit Fixed (Cr)
                          </button>
                          <button
                            onClick={() => setApplyUnitCorrection(false)}
                            className={`rounded-lg px-2.5 py-1 font-medium transition-all ${
                              !applyUnitCorrection
                                ? 'bg-white text-amber-800 shadow-sm'
                                : 'text-amber-700/80 hover:text-amber-900'
                            }`}
                          >
                            As Filed (Raw)
                          </button>
                        </div>
                      )}

                      <div className="inline-flex rounded-full border border-slate-200 bg-slate-100 p-1 text-xs">
                        <button
                          onClick={() => setDisplayUnit('crores')}
                          className={`rounded-full px-3.5 py-1 font-semibold transition-all ${
                            displayUnit === 'crores'
                              ? 'btn-electric'
                              : 'text-ink-500 hover:text-ink-900'
                          }`}
                        >
                          Crores
                        </button>
                        <button
                          onClick={() => setDisplayUnit('lakhs')}
                          className={`rounded-full px-3.5 py-1 font-semibold transition-all ${
                            displayUnit === 'lakhs'
                              ? 'btn-electric'
                              : 'text-ink-500 hover:text-ink-900'
                          }`}
                        >
                          Lakhs
                        </button>
                      </div>
                    </div>
                  </div>

                  <FinancialChart
                    series={analysis.financialSeries}
                    displayUnit={displayUnit}
                    applyUnitCorrection={applyUnitCorrection}
                  />

                  <YearCompare
                    activeAccounts={analysis.activeAccounts}
                    displayUnit={displayUnit}
                    applyUnitCorrection={applyUnitCorrection}
                  />

                  {/* Transparent calculation footnote for CAs & auditors */}
                  <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-slate-100 pt-3.5 text-[11px] text-slate-600">
                    <p>
                      <strong className="font-semibold text-slate-800">Methodology:</strong>{' '}
                      All currency units normalized to {displayUnit === 'crores' ? 'INR Crores (1 Cr = 100 L)' : 'INR Lakhs (1 L = ₹1,00,000)'}.
                      CAGR & multiple computed from earliest (<span className="font-mono">FY {analysis.summary.firstFy}</span>) to latest (<span className="font-mono">FY {analysis.summary.lastFy}</span>) active Accounts.
                    </p>
                    <span className="shrink-0 inline-flex items-center gap-1 font-medium text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Reconciled with source IDs
                    </span>
                  </div>
                </div>
              </section>

              {/* DATA QUALITY AUDIT */}
              <DataQualityPanel
                issues={analysis.issues}
                healthScore={analysis.summary.healthScore}
                rawCount={analysis.rawCount}
                cleanCount={analysis.cleanCount}
              />

              {/* COMPANY RISK INTELLIGENCE RADAR */}
              <RiskRadar analysis={analysis} />

              {/* WHAT IF? SCENARIO SIMULATOR */}
              <ScenarioSimulator
                latestRevenueLakhs={analysis.summary.latestRevenueLakhs}
                latestProfitLakhs={analysis.summary.latestProfitLakhs}
                lastFy={analysis.summary.lastFy}
                displayUnit={displayUnit}
              />

              {/* YEAR-BY-YEAR STORY TIMELINE */}
              <TimelineSection
                financialSeries={analysis.financialSeries}
                corporateEvents={analysis.corporateEvents}
                shareholdersByFy={analysis.shareholdersByFy}
                displayUnit={displayUnit}
                applyUnitCorrection={applyUnitCorrection}
              />

              {/* RAW NORMALIZED LEDGER */}
              <RawLedger
                filings={analysis.filings}
                chronologyIssues={analysis.chronologyIssues}
                displayUnit={displayUnit}
              />
            </div>
          </>
        )}
      </main>

      <footer className="relative overflow-hidden hero-purple-pink text-purple-100 mt-12 border-t border-fuchsia-500/20">
        <div className="lightning-orb -bottom-20 right-10 h-48 w-48 bg-pink-500/30" />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 border border-white/20 text-white">
              <FileText className="h-3.5 w-3.5" />
            </div>
            <p>
              <strong className="font-semibold text-white">FileSure</strong> · Company Filing Story
            </p>
          </div>
          <p className="text-purple-200/90 text-center sm:text-right">
            {analysis.sourceNote || 'All figures are made up for demonstration.'}
          </p>
        </div>
      </footer>

      <DataInputModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onApply={(val) => setRawInput(val)}
      />
    </div>
  );
}
