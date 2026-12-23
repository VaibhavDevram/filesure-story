# FileSure — Company Filing Story

An editorial, CA-friendly single-page web app that transforms raw corporate filings JSON (`Tarangini Packaging Private Limited`) into a clear, trustworthy 60-second story.

## What It Does
- **Executive 60-Second Summary**: Instant narrative, key KPIs (Revenue, Net Profit, Margin, Growth Multiple, CAGR), and Data Health score.
- **Interactive Revenue & Profit Chart**: Compare revenue and net profit across financial years with a live **Crores / Lakhs** toggle and a **Unit Fixed vs As Filed** toggle.
- **Data Audit & Transparency Panel**: Automatically detects every hidden data issue and explains exactly how it was handled.
- **Year-by-Year Story Timeline**: Combines financial performance with incorporation, capital raises, director changes, debt events, and explicit missing-year gaps.
- **Normalized Filing Ledger**: Searchable, filterable audit trail for CAs and lawyers.
- **Edge-Case Handling**: Built-in **Test / Load JSON** modal with one-click presets for Empty input, Malformed JSON, and a Very Long (18-year, 60+ filings) synthetic dataset.

## Hidden Data Issues Detected
1. **Duplicate Filing & Mixed Date Format (`S1081`)**: Appeared twice (`29/10/2019` and `2019-10-29`). Deduplicated by ID and normalized to ISO `YYYY-MM-DD`.
2. **Mixed Currency Units**: Accounts switch between `rupees`, `lakhs`, and `crores`. Normalized into a single comparable unit.
3. **Likely Unit Error (`S1239`, FY 2023-24)**: Filed as `8.91 lakhs` right between `₹6.38 Cr` and `₹11.25 Cr`. Flagged as a likely `crores` typo and toggleable between *Unit Fixed (Cr)* and *As Filed (Raw)*.
4. **Revised Accounts (`S1166` → `S1171`, FY 2021-22)**: Latest revised filing is used in charts/KPIs; both IDs are cited.
5. **Loan Repaid Before Registered (`S1190` vs `S1102`)**: Repayment dated `2019-06-30` precedes registration on `2020-01-20` by ~7 months. Flagged prominently without altering the source date.
6. **Missing Financial Year (`2020-21`)**: Rendered as an explicit gap marker in both the chart and timeline.
7. **Missing Annual Returns**: Noted for years without annual return filings.

## Local Development
```bash
npm install
npm run dev
```

## Build for Production
```bash
npm run build
```

## Deploy (Free Hosts)
- **Vercel**: Import this GitHub repo → Framework Preset: `Vite` → Deploy.
- **Netlify**: Drag and drop the `dist/` folder or connect GitHub (`npm run build`, publish dir `dist`).
- **GitHub Pages**: Build with `npm run build` and deploy `dist/`.
