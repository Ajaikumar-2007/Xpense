import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { formatINR } from '../utils/format';

const PERIOD_OPTIONS = [
  { value: 'this_week', label: 'This week' },
  { value: 'this_month', label: 'This month' },
  { value: 'last_month', label: 'Last month' },
  { value: 'this_year', label: 'This year' },
  { value: 'custom', label: 'Custom range' },
];

export default function SpendingDoughnutCard({
  analytics,
  period,
  onPeriodChange,
  customRange,
  onCustomRangeChange,
  loading,
}) {
  const categories = analytics?.categories || [];
  const totalExpenses = Number(analytics?.total_expenses || 0);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-6 flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Spending by category</h2>
          <p className="text-xs text-slate-400 mt-0.5">Actual expenses from your database</p>
        </div>

        <select
          aria-label="Spending period"
          value={period}
          onChange={(e) => onPeriodChange(e.target.value)}
          className="text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer"
        >
          {PERIOD_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {period === 'custom' && (
        <div className="grid grid-cols-2 gap-2.5 mb-4 p-3 rounded-xl bg-slate-50 border border-slate-100">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">From</label>
            <input
              type="date"
              value={customRange.start}
              onChange={(e) => onCustomRangeChange({ ...customRange, start: e.target.value })}
              className="w-full text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">To</label>
            <input
              type="date"
              value={customRange.end}
              onChange={(e) => onCustomRangeChange({ ...customRange, end: e.target.value })}
              className="w-full text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5"
            />
          </div>
        </div>
      )}

      {/* Chart + Legend */}
      {loading ? (
        <div className="h-56 flex items-center justify-center text-sm text-slate-400">
          Loading spending analytics...
        </div>
      ) : categories.length === 0 ? (
        <div className="h-56 flex flex-col items-center justify-center text-center px-4">
          <div className="w-28 h-28 rounded-full border-[12px] border-slate-100 flex items-center justify-center mb-3">
            <span className="text-xs font-semibold text-slate-400">₹0.00</span>
          </div>
          <p className="text-sm font-medium text-slate-600">No expenses in this period</p>
          <p className="text-xs text-slate-400 mt-1">Add an expense to see your category breakdown.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center my-auto">
          {/* Doughnut */}
          <div className="sm:col-span-5 relative h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categories}
                  dataKey="amount"
                  nameKey="category_name"
                  cx="50%"
                  cy="50%"
                  innerRadius="64%"
                  outerRadius="90%"
                  paddingAngle={2.5}
                  stroke="none"
                >
                  {categories.map((entry) => (
                    <Cell key={entry.category_id} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val) => formatINR(val)}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 4px 16px rgba(15,23,42,0.08)',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Center Label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-2 text-center">
              <span className="text-base font-bold text-slate-900 tabular-nums leading-tight">
                {formatINR(totalExpenses)}
              </span>
              <span className="text-[11px] font-medium text-slate-400 mt-0.5">Total spent</span>
            </div>
          </div>

          {/* Legend */}
          <div className="sm:col-span-7 space-y-2.5">
            {categories.map((item) => (
              <div key={item.category_id} className="flex items-center justify-between text-xs sm:text-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-slate-600 font-medium truncate">{item.category_name}</span>
                </div>
                <div className="flex items-center gap-4 shrink-0 tabular-nums">
                  <span className="text-slate-400 text-xs w-10 text-right">{item.percentage}%</span>
                  <span className="font-semibold text-slate-900 min-w-[78px] text-right">
                    {formatINR(item.amount)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
