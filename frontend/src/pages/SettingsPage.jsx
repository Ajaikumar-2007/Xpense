import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';

export default function SettingsPage({ user, onSaveSettings }) {
  const [name, setName] = useState(user?.name || '');
  const [allowOverdraft, setAllowOverdraft] = useState(Boolean(user?.allow_overdraft));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setAllowOverdraft(Boolean(user.allow_overdraft));
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings({ name: name.trim(), allow_overdraft: allowOverdraft });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Settings</h1>
        <p className="text-sm text-slate-500">Manage your profile and account protection rules</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-6 space-y-5"
      >
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
            Full Name
          </label>
          <input
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Email
            </label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Default Currency
            </label>
            <input
              type="text"
              disabled
              value="INR (₹)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 p-4 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#EEF0FF] text-[#4F46E5] flex items-center justify-center shrink-0 mt-0.5">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Allow Overdraft</p>
              <p className="text-xs text-slate-500 mt-0.5">
                When disabled (recommended), Xpense prevents spending or transferring more than an account&apos;s available balance.
              </p>
            </div>
          </div>

          <input
            type="checkbox"
            aria-label="Allow Overdraft"
            checked={allowOverdraft}
            onChange={(e) => setAllowOverdraft(e.target.checked)}
            className="w-5 h-5 accent-[#5B50EC] rounded cursor-pointer mt-1"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#5B50EC] hover:bg-[#4F46E5] text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
