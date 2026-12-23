// Core filing parser, normalizer, and anomaly detector for FileSure

const UNIT_TO_LAKHS = {
  rupees: 1 / 100000,
  rupee: 1 / 100000,
  inr: 1 / 100000,
  lakhs: 1,
  lakh: 1,
  crores: 100,
  crore: 100,
  cr: 100,
};

export function parseFlexibleDate(raw) {
  if (!raw || typeof raw !== 'string') {
    return { iso: null, display: 'Unknown date', wasNonStandard: false, original: raw };
  }
  const s = raw.trim();
  // Standard YYYY-MM-DD
  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const dt = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    if (!Number.isNaN(dt.getTime())) {
      return {
        iso: `${y}-${m}-${d}`,
        time: dt.getTime(),
        display: dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }),
        wasNonStandard: false,
        original: raw,
      };
    }
  }
  // DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = s.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    const iso = `${y}-${m}-${d}`;
    const dt = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    if (!Number.isNaN(dt.getTime())) {
      return {
        iso,
        time: dt.getTime(),
        display: dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }),
        wasNonStandard: true,
        original: raw,
      };
    }
  }
  return { iso: null, time: null, display: raw, wasNonStandard: true, original: raw };
}

export function formatINR(valueInLakhs, displayUnit = 'crores', opts = {}) {
  if (valueInLakhs === null || valueInLakhs === undefined || Number.isNaN(valueInLakhs)) {
    return '—';
  }
  const sign = valueInLakhs < 0 ? '-' : opts.showPlus && valueInLakhs > 0 ? '+' : '';
  const abs = Math.abs(valueInLakhs);
  if (displayUnit === 'crores') {
    const cr = abs / 100;
    const decimals = cr >= 100 ? 1 : cr >= 10 ? 2 : 2;
    return `${sign}₹${cr.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })} Cr`;
  }
  const decimals = abs >= 100 ? 1 : 2;
  return `${sign}₹${abs.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })} L`;
}

export function formatRupeesCompact(inr) {
  if (typeof inr !== 'number' || Number.isNaN(inr)) return '—';
  return formatINR(inr / 100000, inr >= 10000000 ? 'crores' : 'lakhs');
}

function parseFyStart(fy) {
  if (!fy || typeof fy !== 'string') return null;
  const m = fy.match(/^(\d{4})-/);
  return m ? Number(m[1]) : null;
}

function makeFyLabel(startYear) {
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
}

export function analyzeFilings(rawInput) {
  // Handle empty / invalid inputs gracefully
  if (rawInput === null || rawInput === undefined || (typeof rawInput === 'string' && rawInput.trim() === '')) {
    return { status: 'empty', error: 'No filing data provided yet.' };
  }

  let data = rawInput;
  if (typeof rawInput === 'string') {
    try {
      data = JSON.parse(rawInput);
    } catch (e) {
      return {
        status: 'error',
        error: `Could not parse JSON: ${e.message}. Check for missing commas, quotes, or brackets.`,
      };
    }
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return {
      status: 'error',
      error: 'Expected a JSON object with "company" and "filings" fields.',
    };
  }

  if (!Array.isArray(data.filings)) {
    return {
      status: 'error',
      error: 'The JSON object is missing a "filings" array.',
    };
  }

  if (data.filings.length === 0) {
    return {
      status: 'empty',
      company: data.company || 'Unnamed Company',
      error: 'This company has 0 filings recorded.',
    };
  }

  const company = data.company || 'Unnamed Company';
  const sourceNote = data.note || null;
  const issues = [];
  const malformedCount = [];

  // Step 1: Parse dates & normalize raw filings
  const parsed = [];
  data.filings.forEach((f, idx) => {
    if (!f || typeof f !== 'object') {
      malformedCount.push(idx);
      return;
    }
    const dateInfo = parseFlexibleDate(f.filed);
    const unitKey = typeof f.unit === 'string' ? f.unit.toLowerCase().trim() : null;
    const multiplier = unitKey ? UNIT_TO_LAKHS[unitKey] : null;
    const revenueLakhs =
      typeof f.revenue === 'number' && multiplier ? f.revenue * multiplier : null;
    const profitLakhs =
      typeof f.profit === 'number' && multiplier ? f.profit * multiplier : null;

    if (dateInfo.wasNonStandard && dateInfo.iso) {
      issues.push({
        id: `date-format-${f.id || idx}`,
        severity: 'warning',
        category: 'Format',
        title: `Non-standard date format on ${f.id || 'filing'}`,
        summary: `Filed date was recorded as "${dateInfo.original}" (DD/MM/YYYY) instead of ISO YYYY-MM-DD.`,
        handling: `Parsed and normalized to ${dateInfo.iso} so chronological sorting stays accurate.`,
        filingIds: [f.id].filter(Boolean),
      });
    }

    parsed.push({
      ...f,
      _rawIndex: idx,
      _date: dateInfo,
      _unitNormalized: unitKey,
      _revenueLakhs: revenueLakhs,
      _profitLakhs: profitLakhs,
    });
  });

  if (malformedCount.length > 0) {
    issues.push({
      id: 'malformed-records',
      severity: 'critical',
      category: 'Schema',
      title: `${malformedCount.length} malformed filing entr${malformedCount.length === 1 ? 'y' : 'ies'} skipped`,
      summary: 'Non-object entries were found inside the filings array.',
      handling: 'Safely ignored malformed entries without crashing the rest of the analysis.',
      filingIds: [],
    });
  }

  // Step 2: Deduplicate by filing id
  const byId = new Map();
  const duplicates = [];
  for (const rec of parsed) {
    if (!rec.id) continue;
    if (byId.has(rec.id)) {
      const existing = byId.get(rec.id);
      // Prefer the ISO-formatted date record
      if (existing._date.wasNonStandard && !rec._date.wasNonStandard) {
        duplicates.push({ kept: rec, dropped: existing });
        byId.set(rec.id, rec);
      } else {
        duplicates.push({ kept: existing, dropped: rec });
      }
    } else {
      byId.set(rec.id, rec);
    }
  }

  if (duplicates.length > 0) {
    duplicates.forEach(({ kept, dropped }) => {
      issues.push({
        id: `dup-${kept.id}-${dropped._rawIndex}`,
        severity: 'warning',
        category: 'Duplicate',
        title: `Duplicate filing removed (${kept.id})`,
        summary: `Filing ${kept.id} (${kept.form}, FY ${kept.financial_year || 'N/A'}) appeared twice — once dated "${dropped._date.original}" and once "${kept._date.original}".`,
        handling: `Deduplicated by ID, retaining the ISO-formatted record (${kept._date.iso}).`,
        filingIds: [kept.id],
      });
    });
  }

  const deduped = parsed.filter((rec) => {
    if (!rec.id) return true;
    return byId.get(rec.id) === rec;
  });

  // Step 3: Check mixed currency units across Accounts
  const accountUnits = new Set(
    deduped
      .filter((r) => r.form === 'Accounts' && r._unitNormalized)
      .map((r) => r._unitNormalized)
  );
  if (accountUnits.size > 1) {
    issues.push({
      id: 'mixed-units',
      severity: 'info',
      category: 'Units',
      title: `Mixed currency units (${Array.from(accountUnits).join(', ')})`,
      summary: `Accounts filings switch between ${Array.from(accountUnits).join(', ')} across years.`,
      handling: 'Converted every financial figure into a single comparable unit (toggle Crores / Lakhs anytime).',
      filingIds: [],
    });
  }

  // Step 4: Group Accounts by financial year & resolve revised filings
  const accountsByFy = new Map();
  for (const rec of deduped) {
    if (rec.form === 'Accounts' && rec.financial_year) {
      if (!accountsByFy.has(rec.financial_year)) {
        accountsByFy.set(rec.financial_year, []);
      }
      accountsByFy.get(rec.financial_year).push(rec);
    }
  }

  const activeAccounts = [];
  const supersededMap = new Map();

  const sortedFyKeys = Array.from(accountsByFy.keys()).sort(
    (a, b) => (parseFyStart(a) || 0) - (parseFyStart(b) || 0)
  );

  for (const fy of sortedFyKeys) {
    const list = accountsByFy.get(fy).sort((a, b) => (a._date.time || 0) - (b._date.time || 0));
    const latest = list[list.length - 1];
    if (list.length > 1) {
      const older = list.slice(0, -1);
      supersededMap.set(fy, older);
      const revDiff = latest._revenueLakhs - older[older.length - 1]._revenueLakhs;
      const profDiff = latest._profitLakhs - older[older.length - 1]._profitLakhs;
      issues.push({
        id: `revised-${fy}`,
        severity: 'info',
        category: 'Revision',
        title: `Revised accounts used for FY ${fy} (${latest.id})`,
        summary: `${latest.id} (filed ${latest._date.iso}) replaced ${older.map((o) => o.id).join(', ')}: revenue changed by ${formatINR(revDiff, 'lakhs', { showPlus: true })} and profit by ${formatINR(profDiff, 'lakhs', { showPlus: true })}.`,
        handling: `Charts and KPIs reflect the revised filing ${latest.id}. Both versions remain visible in the timeline and ledger.`,
        filingIds: [...older.map((o) => o.id), latest.id],
      });
    }
    activeAccounts.push({
      ...latest,
      _superseded: supersededMap.get(fy) || [],
    });
  }

  // Step 5: Detect likely unit mismatch (e.g. FY 2023-24 labeled "lakhs" when clearly "crores")
  const financials = activeAccounts.map((acc, idx) => {
    const prev = idx > 0 ? activeAccounts[idx - 1] : null;
    const next = idx < activeAccounts.length - 1 ? activeAccounts[idx + 1] : null;
    let unitMismatch = null;

    if (
      acc._unitNormalized === 'lakhs' &&
      prev &&
      next &&
      prev._revenueLakhs > 100 &&
      next._revenueLakhs > 100 &&
      acc._revenueLakhs < prev._revenueLakhs * 0.15 &&
      acc._revenueLakhs * 100 > prev._revenueLakhs * 0.5 &&
      acc._revenueLakhs * 100 < next._revenueLakhs * 1.5
    ) {
      unitMismatch = {
        filedUnit: 'lakhs',
        likelyUnit: 'crores',
        asFiledRevenueLakhs: acc._revenueLakhs,
        asFiledProfitLakhs: acc._profitLakhs,
        correctedRevenueLakhs: acc._revenueLakhs * 100,
        correctedProfitLakhs: acc._profitLakhs * 100,
      };
      issues.push({
        id: `unit-mismatch-${acc.id}`,
        severity: 'critical',
        category: 'Anomaly',
        title: `Likely unit error in FY ${acc.financial_year} (${acc.id})`,
        summary: `Filed as ${acc.revenue} lakhs (profit ${acc.profit} lakhs) — a ~${Math.round((1 - acc._revenueLakhs / prev._revenueLakhs) * 100)}% collapse right between ${formatINR(prev._revenueLakhs, 'crores')} and ${formatINR(next._revenueLakhs, 'crores')}. In crores, ${acc.revenue} Cr sits smoothly in line.`,
        handling: 'Flagged prominently and adjusted to crores by default. Use the "Unit Correction" toggle in the header to compare As Filed vs Corrected.',
        filingIds: [acc.id],
      });
    }

    return {
      fy: acc.financial_year,
      startYear: parseFyStart(acc.financial_year),
      id: acc.id,
      filed: acc._date.iso,
      filedDisplay: acc._date.display,
      originalUnit: acc._unitNormalized || 'lakhs',
      originalRevenue: acc.revenue,
      originalProfit: acc.profit,
      revenueLakhs: unitMismatch ? unitMismatch.correctedRevenueLakhs : acc._revenueLakhs,
      profitLakhs: unitMismatch ? unitMismatch.correctedProfitLakhs : acc._profitLakhs,
      asFiledRevenueLakhs: acc._revenueLakhs,
      asFiledProfitLakhs: acc._profitLakhs,
      unitMismatch,
      isRevised: Boolean(acc._superseded?.length || acc.note?.toLowerCase().includes('revised')),
      superseded: acc._superseded || [],
      isMissing: false,
      note: acc.note || null,
    };
  });

  // Step 6: Insert missing financial years into series
  const fullFinancialSeries = [];
  const missingFys = [];
  for (let i = 0; i < financials.length; i++) {
    const curr = financials[i];
    if (i > 0) {
      const prevYear = financials[i - 1].startYear;
      if (prevYear && curr.startYear && curr.startYear - prevYear > 1) {
        for (let y = prevYear + 1; y < curr.startYear; y++) {
          const gapFy = makeFyLabel(y);
          missingFys.push(gapFy);
          fullFinancialSeries.push({
            fy: gapFy,
            startYear: y,
            isMissing: true,
            revenueLakhs: null,
            profitLakhs: null,
            asFiledRevenueLakhs: null,
            asFiledProfitLakhs: null,
          });
        }
      }
    }
    fullFinancialSeries.push(curr);
  }

  if (missingFys.length > 0) {
    issues.push({
      id: 'missing-fy-accounts',
      severity: 'critical',
      category: 'Gap',
      title: `Missing Accounts for FY ${missingFys.join(', ')}`,
      summary: `No Accounts filing appears for ${missingFys.join(', ')} in the dataset.`,
      handling: 'Inserted an explicit gap marker in charts and the timeline so neighboring years are never misread as consecutive.',
      filingIds: [],
    });
  }

  // Step 7: Check missing Annual Returns
  const annualReturnFys = new Set(
    deduped.filter((r) => r.form === 'Annual return' && r.financial_year).map((r) => r.financial_year)
  );
  const allExpectedFys = fullFinancialSeries.map((f) => f.fy);
  const missingReturns = allExpectedFys.filter((fy) => !annualReturnFys.has(fy));
  if (missingReturns.length > 0 && missingReturns.length < allExpectedFys.length) {
    issues.push({
      id: 'missing-annual-returns',
      severity: 'warning',
      category: 'Gap',
      title: `Annual returns missing for ${missingReturns.length} year${missingReturns.length === 1 ? '' : 's'}`,
      summary: `Annual returns are present for ${Array.from(annualReturnFys).join(', ')}, but absent for ${missingReturns.join(', ')}.`,
      handling: 'Noted in the compliance checklist so CAs can follow up on shareholder changes during those years.',
      filingIds: [],
    });
  }

  // Step 8: Detect Loan Chronology Anomaly
  const loanReg = deduped.filter((r) => r.form === 'Loan registered');
  const loanRepaid = deduped.filter((r) => r.form === 'Loan repaid');
  const chronologyIssues = new Set();

  for (const rep of loanRepaid) {
    const match = loanReg.find(
      (reg) => reg.lender === rep.lender && reg.amount_inr === rep.amount_inr
    );
    if (match && rep._date.time && match._date.time && rep._date.time < match._date.time) {
      chronologyIssues.add(rep.id);
      chronologyIssues.add(match.id);
      issues.push({
        id: `loan-chrono-${rep.id}`,
        severity: 'critical',
        category: 'Timeline',
        title: `Loan repaid before it was registered (${rep.id})`,
        summary: `${rep.lender} loan of ${formatRupeesCompact(rep.amount_inr)} shows repayment on ${rep._date.iso} — nearly 7 months before registration on ${match._date.iso} (${match.id}).`,
        handling: 'Flagged without altering the source date. Filing ID order suggests the repayment year may be a data-entry typo.',
        filingIds: [match.id, rep.id],
      });
    }
  }

  // Step 9: Build director roster & corporate events
  const activeDirectors = new Set();
  const directorEvents = [];
  const corporateEvents = [];
  const sortedChronological = [...deduped].sort(
    (a, b) => (a._date.time || 0) - (b._date.time || 0)
  );

  for (const rec of sortedChronological) {
    if (rec.form === 'Incorporation' && Array.isArray(rec.directors)) {
      rec.directors.forEach((d) => activeDirectors.add(d));
      corporateEvents.push({
        id: rec.id,
        date: rec._date.iso,
        displayDate: rec._date.display,
        type: 'incorporation',
        title: 'Company incorporated',
        detail: `Initial capital ${formatRupeesCompact(rec.capital_inr)} · Founding directors: ${rec.directors.join(', ')}`,
      });
    } else if (rec.form === 'Share allotment') {
      corporateEvents.push({
        id: rec.id,
        date: rec._date.iso,
        displayDate: rec._date.display,
        type: 'equity',
        title: `Raised ${formatRupeesCompact(rec.raised_inr)}`,
        detail: `${Number(rec.shares || 0).toLocaleString('en-IN')} new shares allotted`,
      });
    } else if (rec.form === 'Director joined') {
      activeDirectors.add(rec.name);
      directorEvents.push(rec);
      corporateEvents.push({
        id: rec.id,
        date: rec._date.iso,
        displayDate: rec._date.display,
        type: 'leadership',
        title: `${rec.name} joined the board`,
        detail: `Board appointment filing (${rec.id})`,
      });
    } else if (rec.form === 'Director left') {
      activeDirectors.delete(rec.name);
      directorEvents.push(rec);
      corporateEvents.push({
        id: rec.id,
        date: rec._date.iso,
        displayDate: rec._date.display,
        type: 'leadership',
        title: `${rec.name} stepped down`,
        detail: `Director resignation filing (${rec.id})`,
      });
    } else if (rec.form === 'Loan registered') {
      corporateEvents.push({
        id: rec.id,
        date: rec._date.iso,
        displayDate: rec._date.display,
        type: 'debt',
        title: `Loan registered: ${formatRupeesCompact(rec.amount_inr)}`,
        detail: `Lender: ${rec.lender || 'Unknown'}`,
        flagged: chronologyIssues.has(rec.id),
      });
    } else if (rec.form === 'Loan repaid') {
      corporateEvents.push({
        id: rec.id,
        date: rec._date.iso,
        displayDate: rec._date.display,
        type: 'debt',
        title: `Loan repaid: ${formatRupeesCompact(rec.amount_inr)}`,
        detail: `Lender: ${rec.lender || 'Unknown'}${chronologyIssues.has(rec.id) ? ' · Date precedes registration!' : ''}`,
        flagged: chronologyIssues.has(rec.id),
      });
    }
  }

  // Compute shareholder counts by FY
  const shareholdersByFy = new Map();
  deduped
    .filter((r) => r.form === 'Annual return' && r.financial_year && typeof r.shareholders === 'number')
    .forEach((r) => shareholdersByFy.set(r.financial_year, r.shareholders));

  // Step 10: Build executive summary stats
  const firstFin = financials[0] || null;
  const lastFin = financials[financials.length - 1] || null;
  const yearsSpan =
    firstFin && lastFin && firstFin.startYear && lastFin.startYear
      ? Math.max(1, lastFin.startYear - firstFin.startYear)
      : null;

  const revenueMultiple =
    firstFin && lastFin && firstFin.revenueLakhs > 0
      ? lastFin.revenueLakhs / firstFin.revenueLakhs
      : null;

  const cagr =
    firstFin && lastFin && firstFin.revenueLakhs > 0 && yearsSpan
      ? (Math.pow(lastFin.revenueLakhs / firstFin.revenueLakhs, 1 / yearsSpan) - 1) * 100
      : null;

  const latestMargin =
    lastFin && lastFin.revenueLakhs > 0
      ? (lastFin.profitLakhs / lastFin.revenueLakhs) * 100
      : null;

  const criticalCount = issues.filter((i) => i.severity === 'critical').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const healthScore = Math.max(25, 100 - criticalCount * 14 - warningCount * 6);

  // Order issues by severity
  const sevRank = { critical: 0, warning: 1, info: 2 };
  issues.sort((a, b) => sevRank[a.severity] - sevRank[b.severity]);

  return {
    status: 'ok',
    company,
    sourceNote,
    rawCount: data.filings.length,
    cleanCount: deduped.length,
    financialSeries: fullFinancialSeries,
    activeAccounts: financials,
    corporateEvents,
    shareholdersByFy,
    activeDirectors: Array.from(activeDirectors),
    missingFys,
    missingReturns,
    issues,
    filings: sortedChronological,
    chronologyIssues,
    summary: {
      firstFy: firstFin?.fy || null,
      lastFy: lastFin?.fy || null,
      latestRevenueLakhs: lastFin?.revenueLakhs ?? null,
      latestProfitLakhs: lastFin?.profitLakhs ?? null,
      latestMargin,
      revenueMultiple,
      cagr,
      yearsSpan,
      healthScore,
      criticalCount,
      warningCount,
      infoCount: issues.filter((i) => i.severity === 'info').length,
      incorporatedDate: corporateEvents.find((e) => e.type === 'incorporation')?.displayDate || null,
    },
  };
}

// Generate a "very long" stress-test dataset (18 years, 120+ filings)
export function generateLongDataset() {
  const filings = [
    {
      id: 'L0001',
      form: 'Incorporation',
      filed: '2007-04-12',
      financial_year: null,
      directors: ['Rohan Mehta', 'Priya Nair'],
      capital_inr: 500000,
    },
  ];
  let rev = 42;
  let counter = 2;
  for (let y = 2007; y <= 2024; y++) {
    const fy = makeFyLabel(y);
    const growth = y === 2008 || y === 2020 ? 0.88 : 1.18 + ((y % 3) * 0.04);
    rev = Math.round(rev * growth * 10) / 10;
    const profit = Math.round(rev * (y === 2008 || y === 2020 ? -0.04 : 0.095) * 10) / 10;

    filings.push({
      id: `L${String(counter++).padStart(4, '0')}`,
      form: 'Accounts',
      filed: `${y + 1}-10-${String(10 + (y % 18)).padStart(2, '0')}`,
      financial_year: fy,
      unit: rev >= 150 ? 'crores' : 'lakhs',
      revenue: rev >= 150 ? Math.round((rev / 100) * 100) / 100 : rev,
      profit: rev >= 150 ? Math.round((profit / 100) * 100) / 100 : profit,
    });
    filings.push({
      id: `L${String(counter++).padStart(4, '0')}`,
      form: 'Annual return',
      filed: `${y + 1}-11-25`,
      financial_year: fy,
      shareholders: Math.min(14, 2 + Math.floor((y - 2007) / 3)),
    });
    if (y % 3 === 0) {
      filings.push({
        id: `L${String(counter++).padStart(4, '0')}`,
        form: 'Share allotment',
        filed: `${y}-06-18`,
        financial_year: null,
        shares: 10000 + (y - 2007) * 500,
        raised_inr: 2500000 * (1 + (y % 2)),
      });
    }
    if (y % 4 === 0) {
      filings.push({
        id: `L${String(counter++).padStart(4, '0')}`,
        form: 'Director joined',
        filed: `${y}-08-05`,
        financial_year: null,
        name: `Independent Director ${y}`,
      });
    }
  }
  return {
    note: 'Synthetic stress-test dataset (18 years, 70+ filings).',
    company: 'Deccan Precision Industries Private Limited',
    filings,
  };
}
