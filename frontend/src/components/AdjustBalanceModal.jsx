import { useEffect, useState } from 'react';
import Modal from './Modal';
import { formatINR } from '../utils/format';

export default function AdjustBalanceModal({ account, onClose, onSaved }) {
  const [newBalance, setNewBalance] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (account) {
      setNewBalance(String(Number(account.balance).toFixed(2)));
      setReason('');
      setError('');
    }
  }, [account]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const parsed = Number(newBalance);
    if (Number.isNaN(parsed) || parsed < 0) {
      setError('Balance must be 0 or greater.');
      return;
    }
    if (!reason.trim()) {
      setError('Please enter a reason for this adjustment.');
      return;
    }

    setSubmitting(true);
    try {
      await onSaved(account.id, parsed, reason.trim());
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to adjust balance.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={Boolean(account)} onClose={onClose} title={`Edit ${account?.name || ''} Balance`}>
      {account && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-xl bg-slate-50 px-4 py-3 flex items-center justify-between text-sm">
            <span className="text-slate-500">Current Balance</span>
            <span className="font-semibold text-slate-900 tabular-nums">
              {formatINR(account.balance)}
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              New Balance (₹)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              autoFocus
              value={newBalance}
              onChange={(e) => setNewBalance(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-base font-semibold tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Reason for Adjustment
            </label>
            <input
              type="text"
              required
              placeholder="e.g., Opening balance, Salary credited, Cash count correction"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#5B50EC] hover:bg-[#4F46E5] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Update Balance'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
