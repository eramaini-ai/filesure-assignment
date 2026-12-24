import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCompactAxis, formatCurrency, formatPct } from '../../engine/formatters';
import type { FinancialYearSummary, UnitDisplayMode } from '../../engine/types';

interface RevenueProfitChartProps {
  financialYears: FinancialYearSummary[];
  unitMode: UnitDisplayMode;
  chartMode: 'revenue_profit' | 'margin';
  previewUnitFix: boolean;
}

interface ChartPoint {
  fy: string;
  revenue: number | null;
  profit: number | null;
  marginPct: number | null;
  yoyRevenuePct: number | null;
  status: FinancialYearSummary['status'];
  filingId?: string;
  rawUnit?: string;
  isRevised: boolean;
  isPreviewCorrected: boolean;
}

export function RevenueProfitChart({
  financialYears,
  unitMode,
  chartMode,
  previewUnitFix,
}: RevenueProfitChartProps) {
  // Cap chart display if a huge synthetic dataset has > 40 years (show latest 40 years)
  const displayYears =
    financialYears.length > 40 ? financialYears.slice(-40) : financialYears;

  const data: ChartPoint[] = displayYears.map((fy) => {
    const useCorrected = previewUnitFix && fy.suspectedUnitCorrected !== undefined;
    const rev = useCorrected ? fy.suspectedUnitCorrected!.revenueInr : fy.revenueInr;
    const prof = useCorrected ? fy.suspectedUnitCorrected!.profitInr : fy.profitInr;
    const yoy = useCorrected ? fy.suspectedUnitCorrected!.yoyRevenuePct : fy.yoyRevenuePct;

    return {
      fy: fy.fy,
      revenue: rev,
      profit: prof,
      marginPct: fy.marginPct !== null ? Number(fy.marginPct.toFixed(2)) : null,
      yoyRevenuePct: yoy,
      status: fy.status,
      filingId: fy.canonicalFiling?.id,
      rawUnit: useCorrected
        ? `${fy.canonicalFiling?.unit} → previewed as crores`
        : fy.canonicalFiling?.unit,
      isRevised: fy.supersededFilings.length > 0,
      isPreviewCorrected: useCorrected,
    };
  });

  const missingFys = data.filter((d) => d.status === 'missing').map((d) => d.fy);

  return (
    <div className="h-72 w-full sm:h-84" aria-label="Multi-year revenue and profit chart">
      <ResponsiveContainer width="100%" height="100%">
        {chartMode === 'revenue_profit' ? (
          <ComposedChart data={data} margin={{ top: 16, right: 12, left: 4, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="fy"
              tick={{ fill: '#475569', fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
            />
            <YAxis
              tickFormatter={(val: number) => formatCompactAxis(val, unitMode)}
              tick={{ fill: '#475569', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={60}
            />
            <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="2 2" />

            {missingFys.map((mfy) => (
              <ReferenceArea
                key={mfy}
                x1={mfy}
                x2={mfy}
                fill="#fef3c7"
                fillOpacity={0.55}
                label={{
                  value: 'Missing FY',
                  position: 'insideTop',
                  fill: '#92400e',
                  fontSize: 10,
                  fontWeight: 600,
                }}
              />
            ))}

            <Tooltip
              cursor={{ fill: '#f1f5f9', opacity: 0.7 }}
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const pt = payload[0].payload as ChartPoint;
                return (
                  <div className="max-w-xs rounded-xl border border-slate-700 bg-slate-900 p-3 text-xs text-slate-100 shadow-xl">
                    <div className="flex items-center justify-between gap-3 border-b border-slate-700 pb-1.5">
                      <span className="font-display font-bold text-white">FY {pt.fy}</span>
                      {pt.filingId ? (
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-blue-300">
                          {pt.filingId}
                          {pt.isRevised ? ' (Revised)' : ''}
                        </span>
                      ) : (
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                          No Filing
                        </span>
                      )}
                    </div>
                    {pt.status === 'missing' ? (
                      <p className="mt-2 text-amber-200">
                        No Accounts filing exists for FY {pt.fy}. Gap preserved without
                        interpolation.
                      </p>
                    ) : (
                      <div className="mt-2 space-y-1 tabular-nums">
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-400">Revenue:</span>
                          <span className="font-semibold text-white">
                            {formatCurrency(pt.revenue, unitMode)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-400">Net Profit:</span>
                          <span
                            className={`font-semibold ${
                              (pt.profit ?? 0) < 0 ? 'text-rose-400' : 'text-emerald-400'
                            }`}
                          >
                            {formatCurrency(pt.profit, unitMode)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-400">Net Margin:</span>
                          <span className="font-semibold text-slate-200">
                            {pt.marginPct !== null ? `${pt.marginPct.toFixed(2)}%` : '—'}
                          </span>
                        </div>
                        {pt.yoyRevenuePct !== null && (
                          <div className="flex justify-between gap-4">
                            <span className="text-slate-400">YoY Revenue:</span>
                            <span className="font-semibold text-slate-200">
                              {formatPct(pt.yoyRevenuePct)}
                            </span>
                          </div>
                        )}
                        <div className="pt-1 text-[10px] text-slate-400">
                          Source unit: <span className="text-slate-200">{pt.rawUnit}</span>
                        </div>
                        {pt.status === 'flagged' && (
                          <div className="mt-1 rounded bg-amber-500/20 p-1.5 text-[10px] text-amber-200">
                            {pt.isPreviewCorrected
                              ? 'Previewing analyst unit hypothesis (Crores). Raw filing declares Lakhs.'
                              : 'Flagged: Suspected unit mislabelling ("lakhs" vs "crores").'}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              }}
            />

            <Bar dataKey="revenue" name="Revenue" radius={[6, 6, 0, 0]} maxBarSize={42}>
              {data.map((entry) => (
                <Cell
                  key={`rev-${entry.fy}`}
                  fill={
                    entry.status === 'flagged'
                      ? entry.isPreviewCorrected
                        ? '#f59e0b'
                        : '#e11d48'
                      : '#1d4ed8'
                  }
                  fillOpacity={entry.isPreviewCorrected ? 0.78 : 0.92}
                />
              ))}
            </Bar>

            <Bar dataKey="profit" name="Net Profit" radius={[6, 6, 0, 0]} maxBarSize={26}>
              {data.map((entry) => (
                <Cell
                  key={`prof-${entry.fy}`}
                  fill={(entry.profit ?? 0) < 0 ? '#dc2626' : '#059669'}
                />
              ))}
            </Bar>
          </ComposedChart>
        ) : (
          <ComposedChart data={data} margin={{ top: 16, right: 12, left: 4, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="fy"
              tick={{ fill: '#475569', fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
            />
            <YAxis
              tickFormatter={(val: number) => `${val}%`}
              tick={{ fill: '#475569', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={48}
            />
            <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="2 2" />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const pt = payload[0].payload as ChartPoint;
                return (
                  <div className="rounded-xl border border-slate-700 bg-slate-900 p-3 text-xs text-slate-100 shadow-xl">
                    <div className="font-display font-bold">FY {pt.fy}</div>
                    <div className="mt-1 tabular-nums">
                      Net Margin:{' '}
                      <strong
                        className={
                          (pt.marginPct ?? 0) < 0 ? 'text-rose-400' : 'text-emerald-400'
                        }
                      >
                        {pt.marginPct !== null ? `${pt.marginPct.toFixed(2)}%` : 'Missing'}
                      </strong>
                    </div>
                  </div>
                );
              }}
            />
            <Line
              type="monotone"
              dataKey="marginPct"
              name="Net Margin %"
              stroke="#0f766e"
              strokeWidth={2.5}
              connectNulls={false}
              dot={{ r: 4, fill: '#0f766e', strokeWidth: 2, stroke: '#fff' }}
            />
          </ComposedChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
