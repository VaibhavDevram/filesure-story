import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
} from 'recharts';
import { formatINR } from '../utils/analyzeFilings';
import { AlertTriangle, Info } from 'lucide-react';

function CustomTooltip({ active, payload, label, displayUnit, applyUnitCorrection }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  if (row.isMissing) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50/95 p-3 shadow-lg backdrop-blur-sm max-w-[240px]">
        <p className="text-xs font-semibold text-amber-800">FY {label}</p>
        <p className="mt-1 text-xs text-amber-700 leading-relaxed">
          No Accounts filing exists for this financial year. Displayed as a gap so neighboring years are not misread as consecutive.
        </p>
      </div>
    );
  }

  const rev = applyUnitCorrection ? row.revenueLakhs : row.asFiledRevenueLakhs;
  const prof = applyUnitCorrection ? row.profitLakhs : row.asFiledProfitLakhs;
  const margin = rev > 0 ? (prof / rev) * 100 : null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 p-3.5 shadow-xl backdrop-blur-sm min-w-[220px]">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2 mb-2">
        <span className="text-xs font-semibold text-ink-900">FY {label}</span>
        <span className="font-mono text-[11px] text-ink-500">{row.id}</span>
      </div>
      <div className="space-y-1.5 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-ink-500">
            <span className="h-2 w-2 rounded-sm bg-brand-600" />
            Revenue
          </span>
          <span className="font-semibold text-ink-900 tabular-nums">
            {formatINR(rev, displayUnit)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-ink-500">
            <span className="h-2 w-2 rounded-full bg-emerald-600" />
            Net profit
          </span>
          <span
            className={`font-semibold tabular-nums ${
              prof < 0 ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {formatINR(prof, displayUnit)}
          </span>
        </div>
        {margin !== null && (
          <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-100">
            <span className="text-ink-500">Net margin</span>
            <span className="font-medium text-ink-700 tabular-nums">
              {margin.toFixed(1)}%
            </span>
          </div>
        )}
      </div>

      {row.unitMismatch && (
        <div className="mt-2.5 flex items-start gap-1.5 rounded-lg bg-amber-50 p-2 text-[11px] text-amber-800 border border-amber-200/70">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-600" />
          <span>
            Filed as <strong>{row.originalRevenue} {row.originalUnit}</strong>.{' '}
            {applyUnitCorrection
              ? 'Shown as crores (likely unit typo).'
              : 'Showing raw as-filed figure.'}
          </span>
        </div>
      )}

      {row.isRevised && (
        <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-brand-50 p-2 text-[11px] text-brand-900 border border-brand-100">
          <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-brand-600" />
          <span>Revised filing used (superseded earlier Accounts).</span>
        </div>
      )}
    </div>
  );
}

export default function FinancialChart({ series, displayUnit, applyUnitCorrection }) {
  const chartData = series.map((item) => {
    const revLakhs = applyUnitCorrection ? item.revenueLakhs : item.asFiledRevenueLakhs;
    const profLakhs = applyUnitCorrection ? item.profitLakhs : item.asFiledProfitLakhs;
    const divisor = displayUnit === 'crores' ? 100 : 1;
    return {
      ...item,
      revDisplay: item.isMissing || revLakhs === null ? null : Number((revLakhs / divisor).toFixed(2)),
      profDisplay: item.isMissing || profLakhs === null ? null : Number((profLakhs / divisor).toFixed(2)),
    };
  });

  const unitLabel = displayUnit === 'crores' ? '₹ Cr' : '₹ L';

  return (
    <div className="w-full">
      <div className="h-[290px] sm:h-[340px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 16, right: 12, left: 0, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
            <XAxis
              dataKey="fy"
              tick={{ fill: '#64748B', fontSize: 12 }}
              axisLine={{ stroke: '#CBD5E1' }}
              tickLine={false}
              interval={chartData.length > 12 ? 1 : 0}
              angle={chartData.length > 12 ? -30 : 0}
              textAnchor={chartData.length > 12 ? 'end' : 'middle'}
              height={chartData.length > 12 ? 48 : 30}
            />
            <YAxis
              yAxisId="left"
              tick={{ fill: '#64748B', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              width={56}
              tickFormatter={(v) => `₹${v}`}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fill: '#64748B', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={48}
              tickFormatter={(v) => `₹${v}`}
              hide
            />
            <Tooltip
              content={
                <CustomTooltip
                  displayUnit={displayUnit}
                  applyUnitCorrection={applyUnitCorrection}
                />
              }
              cursor={{ fill: 'rgba(29, 78, 216, 0.04)' }}
            />
            <ReferenceLine yAxisId="left" y={0} stroke="#94A3B8" strokeWidth={1} />
            <Bar
              yAxisId="left"
              dataKey="revDisplay"
              name={`Revenue (${unitLabel})`}
              radius={[5, 5, 0, 0]}
              maxBarSize={44}
            >
              {chartData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={
                    entry.isMissing
                      ? 'transparent'
                      : entry.unitMismatch && applyUnitCorrection
                        ? '#3B82F6'
                        : '#1D4ED8'
                  }
                  fillOpacity={entry.unitMismatch && applyUnitCorrection ? 0.85 : 0.92}
                  stroke={entry.unitMismatch && applyUnitCorrection ? '#D97706' : 'none'}
                  strokeWidth={entry.unitMismatch && applyUnitCorrection ? 2 : 0}
                  strokeDasharray={entry.unitMismatch && applyUnitCorrection ? '4 2' : '0'}
                />
              ))}
            </Bar>
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="profDisplay"
              name={`Net Profit (${unitLabel})`}
              stroke="#059669"
              strokeWidth={2.5}
              dot={(props) => {
                const { cx, cy, payload } = props;
                if (payload.isMissing || payload.profDisplay === null || !cx || !cy) {
                  return null;
                }
                const isLoss = payload.profDisplay < 0;
                return (
                  <circle
                    key={`dot-${payload.fy}`}
                    cx={cx}
                    cy={cy}
                    r={4.5}
                    fill={isLoss ? '#DC2626' : '#059669'}
                    stroke="#FFFFFF"
                    strokeWidth={2}
                  />
                );
              }}
              activeDot={{ r: 6, strokeWidth: 2, stroke: '#FFFFFF' }}
              connectNulls={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-500">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-brand-600" />
          Revenue ({unitLabel})
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
          Net Profit ({unitLabel})
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-600" />
          Net Loss year
        </span>
        {series.some((s) => s.unitMismatch) && applyUnitCorrection && (
          <span className="flex items-center gap-1.5 text-amber-700 font-medium">
            <span className="h-2.5 w-2.5 rounded-sm border-2 border-dashed border-amber-600 bg-blue-400" />
            Adjusted unit (likely crores)
          </span>
        )}
        {series.some((s) => s.isMissing) && (
          <span className="flex items-center gap-1.5 text-ink-500">
            <span className="inline-block h-2.5 w-4 border border-dashed border-slate-400 rounded-sm" />
            Missing filing year (no bar)
          </span>
        )}
      </div>
    </div>
  );
}
