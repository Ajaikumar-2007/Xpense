import { useEffect, useState } from 'react';
import {
  Banknote,
  Smartphone,
  Wallet,
  IndianRupee,
  Pencil,
  Trash2,
  Plus,
  ArrowRight,
  Search,
} from 'lucide-react';
import CategoryIcon from '../components/CategoryIcon';
import SpendingDoughnutCard from '../components/SpendingDoughnutCard';
import { formatDateTime, formatINR } from '../utils/format';

const ACCOUNT_META = {
  cash: {
    icon: Banknote,
    accent: 'text-emerald-600 bg-emerald-50',
    subtitle: 'Physical cash available',
  },
  google_pay: {
    icon: Smartphone,
    accent: 'text-[#5B50EC] bg-[#EEF0FF]',
    subtitle: 'UPI / Google Pay balance',
  },
  wallet: {
    icon: Wallet,
    accent: 'text-sky-600 bg-sky-50',
    subtitle: 'Personal wallet balance',
  },
};

export default function OverviewPage({
  accounts,
  totalBalance,
  categories,
  recentTransactions,
  analytics,
  period,
  onPeriodChange,
  customRange,
  onCustomRangeChange,
  analyticsLoading,
  onQuickAdd,
  onAdjustAccount,
  onEditTransaction,
  onDeleteTransaction,
  onViewAllTransactions,
}) {
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [txType, setTxType] = useState('expense');
  const [categoryId, setCategoryId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localSearch, setLocalSearch] = useState('');

  useEffect(() => {
    if (accounts.length > 0 && !selectedAccountId) {
      const gpay = accounts.find((a) => a.slug === 'google_pay') || accounts[0];
      setSelectedAccountId(String(gpay.id));
    }
  }, [accounts, selectedAccountId]);

  const handleQuickSubmit = async (e) => {
    e.preventDefault();
    const parsed = Number(amount);
    if (Number.isNaN(parsed) || parsed <= 0 || !description.trim() || !selectedAccountId) {
      return;
    }

    setSubmitting(true);
    try {
      await onQuickAdd({
        amount: parsed,
        description: description.trim(),
        account_id: Number(selectedAccountId),
        category_id: categoryId ? Number(categoryId) : null,
        type: txType,
      });
      setAmount('');
      setDescription('');
      setCategoryId('');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredRecent = recentTransactions.filter((tx) => {
    if (!localSearch.trim()) return true;
    const q = localSearch.toLowerCase();
    return (
      tx.description.toLowerCase().includes(q) ||
      tx.category_name.toLowerCase().includes(q) ||
      tx.account_name.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Row 1: 4 Money Overview Cards */}
      <section aria-label="Money overview" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {accounts.map((acc) => {
          const meta = ACCOUNT_META[acc.slug] || ACCOUNT_META.wallet;
          const Icon = meta.icon;
          return (
            <div
              key={acc.id}
              className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-5 flex flex-col justify-between transition-shadow hover:shadow-[0_6px_20px_rgba(15,23,42,0.05)]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${meta.accent}`}>
                    <Icon className="w-[18px] h-[18px]" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">{acc.name}</p>
                    <p className="text-[11px] text-slate-400">{meta.subtitle}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onAdjustAccount(acc)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-500 bg-slate-50 hover:bg-[#EEF0FF] hover:text-[#4F46E5] transition-colors cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              </div>

              <div className="mt-4">
                <p className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                  {formatINR(acc.balance)}
                </p>
              </div>
            </div>
          );
        })}

        {/* Total Available Balance Card */}
        <div className="bg-gradient-to-br from-[#5B50EC] to-[#4338CA] rounded-2xl shadow-[0_8px_24px_rgba(91,80,236,0.22)] p-5 text-white flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                <IndianRupee className="w-[18px] h-[18px] text-white" />
              </div>
              <div>
                <p className="text-xs font-semibold text-indigo-100">Total Available Balance</p>
                <p className="text-[11px] text-indigo-200">Cash + Google Pay + Wallet</p>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <p className="text-2xl font-bold tracking-tight tabular-nums">
              {formatINR(totalBalance)}
            </p>
          </div>
        </div>
      </section>

      {/* Row 2: Quick Expense Add + Spending by Category */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Quick Expense Add */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Quick Expense Add</h2>
                <p className="text-xs text-slate-400 mt-0.5">Record spending in seconds</p>
              </div>

              <div className="inline-flex p-0.5 rounded-xl bg-slate-100 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setTxType('expense')}
                  className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                    txType === 'expense' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  Expense
                </button>
                <button
                  type="button"
                  onClick={() => setTxType('income')}
                  className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                    txType === 'income' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  Income
                </button>
              </div>
            </div>

            <form onSubmit={handleQuickSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Amount (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-bold text-slate-400">
                    ₹
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="150"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 pl-9 pr-4 py-2.5 text-lg font-bold tabular-nums text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Description
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Lunch, Uber ride, Groceries"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Payment Account
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {accounts.map((acc) => {
                    const active = String(acc.id) === String(selectedAccountId);
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setSelectedAccountId(String(acc.id))}
                        className={`rounded-xl border px-2.5 py-2 text-left transition-all cursor-pointer ${
                          active
                            ? 'border-[#5B50EC] bg-[#EEF0FF] text-[#4F46E5]'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <p className="text-xs font-semibold truncate">{acc.name}</p>
                        <p className="text-[11px] opacity-80 tabular-nums truncate mt-0.5">
                          {formatINR(acc.balance)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {txType === 'expense' && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">
                    Category (optional — auto-detected if left blank)
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="">Auto-detect from description</option>
                    {categories
                      .filter((c) => c.name !== 'Income')
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm text-white shadow-sm transition-all cursor-pointer disabled:opacity-60 ${
                  txType === 'income'
                    ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200'
                    : 'bg-[#5B50EC] hover:bg-[#4F46E5] shadow-indigo-200'
                }`}
              >
                <Plus className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Saving...'
                    : txType === 'income'
                      ? 'ADD INCOME'
                      : 'ADD EXPENSE'}
                </span>
              </button>
            </form>
          </div>
        </div>

        {/* Spending by Category */}
        <div className="lg:col-span-7">
          <SpendingDoughnutCard
            analytics={analytics}
            period={period}
            onPeriodChange={onPeriodChange}
            customRange={customRange}
            onCustomRangeChange={onCustomRangeChange}
            loading={analyticsLoading}
          />
        </div>
      </section>

      {/* Row 3: Recent Transactions */}
      <section className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Recent transactions</h2>
            <p className="text-xs text-slate-400 mt-0.5">Latest activity across all accounts</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Filter recent..."
                className="w-40 sm:w-52 bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <button
              type="button"
              onClick={onViewAllTransactions}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B50EC] hover:text-[#4338CA] cursor-pointer"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {filteredRecent.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-400">
            No transactions yet. Use Quick Expense Add above to record your first expense.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredRecent.slice(0, 7).map((tx) => {
              const isIncome = tx.type === 'income';
              return (
                <div
                  key={tx.id}
                  className="py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 -mx-2 px-2 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <CategoryIcon icon={tx.category_icon} color={tx.category_color} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {tx.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-0.5">
                        <span className="font-medium text-slate-500">{tx.category_name}</span>
                        <span>•</span>
                        <span>{tx.account_name}</span>
                        <span>•</span>
                        <span>{formatDateTime(tx.occurred_at)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`text-sm font-semibold tabular-nums ${
                        isIncome ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatINR(tx.amount)}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditTransaction(tx)}
                        aria-label={`Edit ${tx.description}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTransaction(tx)}
                        aria-label={`Delete ${tx.description}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
