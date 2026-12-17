import { useEffect, useState } from 'react';
import { ArrowRightLeft, Pencil, History, ArrowRight } from 'lucide-react';
import { formatDateTime, formatINR } from '../utils/format';

export default function AccountsPage({
  accounts,
  totalBalance,
  transactions,
  adjustments,
  transfers,
  onAdjustAccount,
  onTransfer,
}) {
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [selectedHistoryAccId, setSelectedHistoryAccId] = useState('');

  useEffect(() => {
    if (accounts.length >= 2 && !fromId) {
      setFromId(String(accounts[1]?.id || accounts[0].id));
      setToId(String(accounts[0].id));
    }
    if (accounts.length > 0 && !selectedHistoryAccId) {
      setSelectedHistoryAccId(String(accounts[0].id));
    }
  }, [accounts, fromId, selectedHistoryAccId]);

  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    const parsed = Number(amount);
    if (Number.isNaN(parsed) || parsed <= 0) return;

    setSubmitting(true);
    try {
      await onTransfer({
        from_account_id: Number(fromId),
        to_account_id: Number(toId),
        amount: parsed,
        note: note.trim(),
      });
      setAmount('');
      setNote('');
    } finally {
      setSubmitting(false);
    }
  };

  const accountTransactions = transactions.filter(
    (tx) => String(tx.account_id) === String(selectedHistoryAccId)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Account Management</h1>
          <p className="text-sm text-slate-500">
            Adjust Cash, Google Pay & Wallet balances, transfer funds, and review audit logs
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm">
          <span className="text-slate-500 mr-2">Total Available:</span>
          <span className="font-bold text-slate-900 tabular-nums">{formatINR(totalBalance)}</span>
        </div>
      </div>

      {/* 3 Account Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {accounts.map((acc) => (
          <div
            key={acc.id}
            className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-5 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-700">{acc.name}</h2>
              <button
                type="button"
                onClick={() => onAdjustAccount(acc)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#4F46E5] bg-[#EEF0FF] hover:bg-indigo-100 transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Adjust Balance</span>
              </button>
            </div>
            <p className="text-2xl font-bold text-slate-900 tabular-nums mt-4">
              {formatINR(acc.balance)}
            </p>
          </div>
        ))}
      </div>

      {/* Transfer + Account History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Transfer Form */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-6">
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-8 h-8 rounded-lg bg-[#EEF0FF] text-[#4F46E5] flex items-center justify-center">
              <ArrowRightLeft className="w-4 h-4" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">Transfer Between Accounts</h2>
          </div>
          <p className="text-xs text-slate-400 mb-5">
            Transfers move funds between your accounts and are never counted as expenses or income.
          </p>

          <form onSubmit={handleTransferSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  From
                </label>
                <select
                  value={fromId}
                  onChange={(e) => setFromId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({formatINR(a.balance)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  To
                </label>
                <select
                  value={toId}
                  onChange={(e) => setToId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({formatINR(a.balance)})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Amount (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="500"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-base font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Note (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g., ATM withdrawal to wallet"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[#5B50EC] hover:bg-[#4F46E5] text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Transferring...' : 'Transfer Money'}
            </button>
          </form>
        </div>

        {/* Account-wise Transaction History */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-base font-semibold text-slate-900">Account Transaction History</h2>
            <select
              aria-label="Select account for history"
              value={selectedHistoryAccId}
              onChange={(e) => setSelectedHistoryAccId(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium bg-slate-50"
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          {accountTransactions.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">
              No transactions recorded for this account yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto pr-1">
              {accountTransactions.map((tx) => (
                <div key={tx.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{tx.description}</p>
                    <p className="text-xs text-slate-400">
                      {tx.category_name} • {formatDateTime(tx.occurred_at)}
                    </p>
                  </div>
                  <span
                    className={`font-semibold tabular-nums shrink-0 ${
                      tx.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatINR(tx.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Audit Logs: Balance Adjustments & Transfers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-6">
          <div className="flex items-center gap-2 mb-4">
            <History className="w-4 h-4 text-slate-500" />
            <h2 className="text-base font-semibold text-slate-900">Balance Adjustments Log</h2>
          </div>

          {adjustments.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No manual adjustments yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {adjustments.map((adj) => {
                const delta = Number(adj.delta);
                return (
                  <div key={adj.id} className="py-3 flex items-center justify-between gap-3 text-xs sm:text-sm">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">
                        {adj.account_name} — <span className="font-normal text-slate-600">{adj.reason}</span>
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {formatINR(adj.previous_balance)} → {formatINR(adj.new_balance)} • {formatDateTime(adj.created_at)}
                      </p>
                    </div>
                    <span
                      className={`font-semibold tabular-nums shrink-0 ${
                        delta >= 0 ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {delta >= 0 ? '+' : ''}
                      {formatINR(delta)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-6">
          <div className="flex items-center gap-2 mb-4">
            <ArrowRightLeft className="w-4 h-4 text-slate-500" />
            <h2 className="text-base font-semibold text-slate-900">Transfer History</h2>
          </div>

          {transfers.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No transfers recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {transfers.map((tr) => (
                <div key={tr.id} className="py-3 flex items-center justify-between gap-3 text-xs sm:text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                      <span>{tr.from_account_name}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      <span>{tr.to_account_name}</span>
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {tr.note ? `${tr.note} • ` : ''}
                      {formatDateTime(tr.created_at)}
                    </p>
                  </div>
                  <span className="font-semibold text-indigo-600 tabular-nums shrink-0">
                    {formatINR(tr.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
