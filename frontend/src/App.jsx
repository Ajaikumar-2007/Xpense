import { useCallback, useEffect, useState } from 'react';
import api from './api/client';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import Toast from './components/Toast';
import AdjustBalanceModal from './components/AdjustBalanceModal';
import EditTransactionModal from './components/EditTransactionModal';
import Modal from './components/Modal';
import AuthPage from './pages/AuthPage';
import OverviewPage from './pages/OverviewPage';
import TransactionsPage from './pages/TransactionsPage';
import AccountsPage from './pages/AccountsPage';
import AnalyticsPage from './pages/AnalyticsPage';
import SettingsPage from './pages/SettingsPage';
import { formatINR } from './utils/format';

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [accounts, setAccounts] = useState([]);
  const [totalBalance, setTotalBalance] = useState(0);
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [adjustments, setAdjustments] = useState([]);
  const [transfers, setTransfers] = useState([]);

  const [period, setPeriod] = useState('this_month');
  const [customRange, setCustomRange] = useState({ start: '', end: '' });
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [adjustingAccount, setAdjustingAccount] = useState(null);
  const [editingTx, setEditingTx] = useState(null);
  const [deletingTx, setDeletingTx] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  }, []);

  const fetchAnalytics = useCallback(
    async (targetPeriod = period, targetRange = customRange) => {
      if (targetPeriod === 'custom' && (!targetRange.start || !targetRange.end)) {
        return;
      }
      setAnalyticsLoading(true);
      try {
        const params = { period: targetPeriod };
        if (targetPeriod === 'custom') {
          params.start_date = `${targetRange.start}T00:00:00Z`;
          params.end_date = `${targetRange.end}T23:59:59Z`;
        }
        const { data } = await api.get('/analytics/spending', { params });
        setAnalytics(data);
      } catch (err) {
        showToast(err.response?.data?.detail || 'Failed to load analytics.', 'error');
      } finally {
        setAnalyticsLoading(false);
      }
    },
    [period, customRange, showToast]
  );

  const loadAllData = useCallback(async () => {
    const [accRes, catRes, txRes, adjRes, trRes] = await Promise.all([
      api.get('/accounts'),
      api.get('/categories'),
      api.get('/transactions', { params: { limit: 200 } }),
      api.get('/accounts/adjustments'),
      api.get('/accounts/transfers'),
    ]);

    setAccounts(accRes.data.accounts);
    setTotalBalance(accRes.data.total_balance);
    setCategories(catRes.data);
    setTransactions(txRes.data.items);
    setAdjustments(adjRes.data);
    setTransfers(trRes.data);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
    };
    window.addEventListener('finaity:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('finaity:unauthorized', handleUnauthorized);
  }, []);

  useEffect(() => {
    const init = async () => {
      const token = localStorage.getItem('finaity_token');
      if (!token) {
        setBooting(false);
        return;
      }
      try {
        const { data } = await api.get('/auth/me');
        setUser(data);
      } catch {
        localStorage.removeItem('finaity_token');
      } finally {
        setBooting(false);
      }
    };
    init();
  }, []);

  useEffect(() => {
    if (!user) return;
    loadAllData();
    fetchAnalytics(period, customRange);
  }, [user, loadAllData, fetchAnalytics, period, customRange]);

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    localStorage.removeItem('finaity_token');
    setUser(null);
    setAccounts([]);
    setTransactions([]);
  };

  const handleQuickAdd = async (payload) => {
    try {
      const { data } = await api.post('/transactions', payload);
      await Promise.all([loadAllData(), fetchAnalytics(period, customRange)]);
      const label = data.type === 'income' ? 'Income' : 'Expense';
      showToast(`${label} ${formatINR(data.amount)} recorded under ${data.category_name}!`);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Could not save transaction.', 'error');
      throw err;
    }
  };

  const handleAdjustAccount = async (accountId, newBalance, reason) => {
    await api.post(`/accounts/${accountId}/adjust`, {
      new_balance: newBalance,
      reason,
    });
    await loadAllData();
    showToast('Account balance updated.');
  };

  const handleEditTransaction = async (txId, updates) => {
    await api.patch(`/transactions/${txId}`, updates);
    await Promise.all([loadAllData(), fetchAnalytics(period, customRange)]);
    showToast('Transaction updated.');
  };

  const confirmDeleteTransaction = async () => {
    if (!deletingTx) return;
    try {
      await api.delete(`/transactions/${deletingTx.id}`);
      setDeletingTx(null);
      await Promise.all([loadAllData(), fetchAnalytics(period, customRange)]);
      showToast('Transaction deleted and balance restored.');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to delete transaction.', 'error');
    }
  };

  const handleTransfer = async (payload) => {
    try {
      await api.post('/accounts/transfer', payload);
      await loadAllData();
      showToast(`Transferred ${formatINR(payload.amount)} successfully.`);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Transfer failed.', 'error');
      throw err;
    }
  };

  const handleSaveSettings = async (updates) => {
    try {
      const { data } = await api.patch('/auth/settings', updates);
      setUser(data);
      showToast('Settings saved.');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to update settings.', 'error');
    }
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-[#F6F7FB] flex items-center justify-center text-sm font-medium text-slate-500">
        Loading Xpense...
      </div>
    );
  }

  if (!user) {
    return <AuthPage onAuthenticated={(u) => setUser(u)} />;
  }

  return (
    <div className="min-h-screen bg-[#F6F7FB] flex">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onLogout={handleLogout}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          user={user}
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            if (val.trim() && activeTab !== 'transactions') {
              setActiveTab('transactions');
            }
          }}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onGoToAccounts={() => setActiveTab('accounts')}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewPage
              accounts={accounts}
              totalBalance={totalBalance}
              categories={categories}
              recentTransactions={transactions}
              analytics={analytics}
              period={period}
              onPeriodChange={setPeriod}
              customRange={customRange}
              onCustomRangeChange={setCustomRange}
              analyticsLoading={analyticsLoading}
              onQuickAdd={handleQuickAdd}
              onAdjustAccount={setAdjustingAccount}
              onEditTransaction={setEditingTx}
              onDeleteTransaction={setDeletingTx}
              onViewAllTransactions={() => setActiveTab('transactions')}
            />
          )}

          {activeTab === 'transactions' && (
            <TransactionsPage
              transactions={transactions}
              accounts={accounts}
              categories={categories}
              globalSearch={searchQuery}
              onEditTransaction={setEditingTx}
              onDeleteTransaction={setDeletingTx}
            />
          )}

          {activeTab === 'accounts' && (
            <AccountsPage
              accounts={accounts}
              totalBalance={totalBalance}
              transactions={transactions}
              adjustments={adjustments}
              transfers={transfers}
              onAdjustAccount={setAdjustingAccount}
              onTransfer={handleTransfer}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsPage
              analytics={analytics}
              period={period}
              onPeriodChange={setPeriod}
              customRange={customRange}
              onCustomRangeChange={setCustomRange}
              loading={analyticsLoading}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsPage user={user} onSaveSettings={handleSaveSettings} />
          )}
        </main>
      </div>

      <AdjustBalanceModal
        account={adjustingAccount}
        onClose={() => setAdjustingAccount(null)}
        onSaved={handleAdjustAccount}
      />

      <EditTransactionModal
        transaction={editingTx}
        accounts={accounts}
        categories={categories}
        onClose={() => setEditingTx(null)}
        onSaved={handleEditTransaction}
      />

      <Modal
        open={Boolean(deletingTx)}
        onClose={() => setDeletingTx(null)}
        title="Delete Transaction?"
      >
        {deletingTx && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-slate-900">{deletingTx.description}</span> (
              <span className="font-semibold">{formatINR(deletingTx.amount)}</span>)? Your{' '}
              <span className="font-semibold">{deletingTx.account_name}</span> balance will be
              automatically restored.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                autoFocus
                onClick={() => setDeletingTx(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteTransaction}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
