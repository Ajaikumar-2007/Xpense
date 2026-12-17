import SpendingDoughnutCard from '../components/SpendingDoughnutCard';
import { formatINR } from '../utils/format';

export default function AnalyticsPage({
  analytics,
  period,
  onPeriodChange,
  customRange,
  onCustomRangeChange,
  loading,
}) {
  const categories = analytics?.categories || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Spending Analytics</h1>
        <p className="text-sm text-slate-500">
          Detailed category breakdown and spending percentages from your actual transactions
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-5">
          <p className="text-xs font-semibold text-slate-500">Total Expenses</p>
          <p className="text-2xl font-bold text-rose-600 tabular-nums mt-2">
            {formatINR(analytics?.total_expenses || 0)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-5">
          <p className="text-xs font-semibold text-slate-500">Total Income</p>
          <p className="text-2xl font-bold text-emerald-600 tabular-nums mt-2">
            {formatINR(analytics?.total_income || 0)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-5">
          <p className="text-xs font-semibold text-slate-500">Active Categories</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums mt-2">{categories.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <SpendingDoughnutCard
            analytics={analytics}
            period={period}
            onPeriodChange={onPeriodChange}
            customRange={customRange}
            onCustomRangeChange={onCustomRangeChange}
            loading={loading}
          />
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Category Breakdown</h2>
          {categories.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">No spending data for this period.</p>
          ) : (
            <div className="space-y-4">
              {categories.map((c) => (
                <div key={c.category_id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: c.color }}
                      />
                      <span className="font-medium text-slate-800">{c.category_name}</span>
                      <span className="text-xs text-slate-400">({c.count} tx)</span>
                    </div>
                    <div className="tabular-nums font-semibold text-slate-900">
                      {formatINR(c.amount)}{' '}
                      <span className="text-xs font-normal text-slate-400">({c.percentage}%)</span>
                    </div>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, c.percentage)}%`,
                        backgroundColor: c.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
