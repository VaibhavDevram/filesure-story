import React, { useMemo, useState } from 'react';
import { Search, AlertTriangle, ChevronDown, ChevronUp, Download } from 'lucide-react';
import { formatINR, formatRupeesCompact } from '../utils/analyzeFilings';

export default function RawLedger({ filings, chronologyIssues, displayUnit }) {
  const [query, setQuery] = useState('');
  const [formFilter, setFormFilter] = useState('All');
  const [expanded, setExpanded] = useState(false);

  const formTypes = useMemo(() => {
    const s = new Set(filings.map((f) => f.form).filter(Boolean));
    return ['All', ...Array.from(s)];
  }, [filings]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return filings.filter((f) => {
      if (formFilter !== 'All' && f.form !== formFilter) return false;
      if (!q) return true;
      return (
        String(f.id || '').toLowerCase().includes(q) ||
        String(f.form || '').toLowerCase().includes(q) ||
        String(f.financial_year || '').toLowerCase().includes(q) ||
        String(f.name || '').toLowerCase().includes(q) ||
        String(f.lender || '').toLowerCase().includes(q)
      );
    });
  }, [filings, query, formFilter]);

  const visible = expanded ? filtered : filtered.slice(0, 12);
  const hasMore = filtered.length > 12;

  const handleExportCSV = () => {
    const headers = ['ID', 'Form', 'Financial Year', 'Filed Date (ISO)', 'Original Unit', 'Revenue', 'Profit', 'Note'];
    const rows = filtered.map((f) => [
      f.id || '',
      f.form || '',
      f.financial_year || '',
      f._date?.iso || f.filed || '',
      f.unit || '',
      f.revenue ?? '',
      f.profit ?? '',
      (f.note || '').replace(/,/g, ';'),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'filesure-normalized-ledger.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section id="ledger" className="scroll-mt-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 mb-1">
            Audit Trail
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-ink-900 tracking-tight">
            Normalized filing ledger
          </h2>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search className="h-4 w-4 text-ink-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ID, form, FY..."
              className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>
          <select
            value={formFilter}
            onChange={(e) => setFormFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-ink-700 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
          >
            {formTypes.map((ft) => (
              <option key={ft} value={ft}>
                {ft}
              </option>
            ))}
          </select>
          <button
            onClick={handleExportCSV}
            className="btn-soft inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl border border-purple-200/70 bg-white/90 backdrop-blur-sm shadow-lg shadow-purple-900/5">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-purple-100 text-left text-xs">
            <thead className="bg-gradient-to-r from-purple-50 to-pink-50 text-[11px] font-semibold uppercase tracking-wider text-purple-900/80">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Form</th>
                <th className="px-4 py-3">FY</th>
                <th className="px-4 py-3">Filed Date</th>
                <th className="px-4 py-3">Key Figure / Detail</th>
                <th className="px-4 py-3">Flags</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((f, idx) => {
                const isFlagged = chronologyIssues?.has(f.id);
                let detail = '—';
                if (f.form === 'Accounts') {
                  detail = `Rev ${formatINR(f._revenueLakhs, displayUnit)} · Profit ${formatINR(f._profitLakhs, displayUnit)}`;
                } else if (f.form === 'Incorporation') {
                  detail = `Capital ${formatRupeesCompact(f.capital_inr)}`;
                } else if (f.form === 'Share allotment') {
                  detail = `${Number(f.shares || 0).toLocaleString('en-IN')} shares (${formatRupeesCompact(f.raised_inr)})`;
                } else if (f.form === 'Annual return') {
                  detail = `${f.shareholders} shareholders`;
                } else if (f.form === 'Loan registered' || f.form === 'Loan repaid') {
                  detail = `${f.lender} · ${formatRupeesCompact(f.amount_inr)}`;
                } else if (f.name) {
                  detail = f.name;
                }

                return (
                  <tr
                    key={`${f.id || 'row'}-${idx}`}
                    className={`hover:bg-slate-50/80 transition-colors ${
                      isFlagged ? 'bg-rose-50/40' : ''
                    }`}
                  >
                    <td className="px-4 py-3 font-mono font-medium text-ink-900 whitespace-nowrap">
                      {f.id || '—'}
                    </td>
                    <td className="px-4 py-3 font-medium text-ink-700 whitespace-nowrap">
                      {f.form}
                    </td>
                    <td className="px-4 py-3 font-mono text-ink-500 whitespace-nowrap">
                      {f.financial_year || '—'}
                    </td>
                    <td className="px-4 py-3 text-ink-700 whitespace-nowrap tabular-nums">
                      {f._date?.iso || f.filed}
                    </td>
                    <td className="px-4 py-3 text-ink-700">{detail}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        {isFlagged && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                            <AlertTriangle className="h-3 w-3" />
                            Chronology
                          </span>
                        )}
                        {f.note && (
                          <span className="rounded-full bg-brand-50 border border-brand-200 px-2 py-0.5 text-[10px] font-semibold text-brand-700">
                            {f.note}
                          </span>
                        )}
                        {!isFlagged && !f.note && (
                          <span className="text-ink-400">OK</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {visible.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-ink-500">
                    No filings match your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {hasMore && (
          <div className="border-t border-slate-200 bg-slate-50 px-4 py-2.5 flex items-center justify-between text-xs text-ink-500">
            <span>
              Showing {visible.length} of {filtered.length} filings
            </span>
            <button
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:text-brand-700"
            >
              {expanded ? (
                <>
                  Show less <ChevronUp className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  Show all {filtered.length} <ChevronDown className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
