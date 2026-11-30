/**
 * Buyer Prepaid Wallet page (Sandbox / Test Mode).
 */
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiDollarSign, FiPlusCircle, FiShield, FiArrowDownLeft, FiArrowUpRight } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function WalletPage() {
  const { t } = useTranslation();
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [sandboxNotice, setSandboxNotice] = useState('');
  const [amount, setAmount] = useState('50000');
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadWallet = async () => {
    try {
      const res = await api.get('/wallet');
      setWallet(res.data.data.wallet);
      setTransactions(res.data.data.transactions);
      setSandboxNotice(res.data.data.sandboxNotice);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load wallet');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWallet();
  }, []);

  const handleAddFunds = async (e) => {
    e.preventDefault();
    setAdding(true);
    try {
      const idempotencyKey = `sbx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const res = await api.post('/wallet/add-funds', {
        amount: Number(amount),
        idempotencyKey,
      });
      toast.success(res.data.message);
      await loadWallet();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add funds');
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <div className="py-12 text-center text-gray-500">Loading buyer wallet…</div>;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('wallet.title')}</h1>
        <p className="text-sm text-gray-500">{t('wallet.subtitle')}</p>
      </div>

      {sandboxNotice && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <FiShield className="shrink-0" />
          <span>{sandboxNotice}</span>
        </div>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        {/* Balance Card */}
        <div className="card bg-gradient-to-br from-primary-700 to-primary-800 text-white">
          <p className="text-xs uppercase tracking-wider text-primary-100">Available Sandbox Balance</p>
          <p className="mt-3 text-4xl font-extrabold flex items-center gap-1">
            <FiDollarSign /> ₹{(wallet?.balance ?? 0).toLocaleString('en-IN')}
          </p>
          <p className="mt-2 text-xs text-primary-100">
            Status: Sandbox Test Mode · Currency: {wallet?.currency || 'INR'}
          </p>
        </div>

        {/* Add Funds Form */}
        <form onSubmit={handleAddFunds} className="card space-y-4">
          <h2 className="font-bold text-gray-900">Add Sandbox Funds</h2>
          <div>
            <label className="block text-xs font-medium text-gray-600">Amount (₹)</label>
            <input
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              className="input-field mt-1 font-bold"
            />
          </div>
          <div className="flex gap-2">
            {[10000, 50000, 250000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmount(String(preset))}
                className="rounded border border-gray-300 px-2.5 py-1 text-xs font-medium hover:bg-gray-50"
              >
                ₹{preset.toLocaleString('en-IN')}
              </button>
            ))}
          </div>
          <button type="submit" disabled={adding} className="btn-primary flex w-full items-center justify-center gap-2 text-sm">
            <FiPlusCircle /> {adding ? 'Processing…' : 'Add Funds (Sandbox)'}
          </button>
        </form>
      </div>

      {/* Wallet Ledger */}
      <div className="card">
        <h2 className="mb-4 text-lg font-bold text-gray-900">Wallet Transaction Ledger</h2>
        {transactions.length === 0 ? (
          <p className="text-sm text-gray-500">No wallet transactions yet.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {transactions.map((t) => (
              <div key={t._id} className="flex items-center justify-between py-3 text-sm">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full ${
                      t.type === 'CREDIT' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {t.type === 'CREDIT' ? <FiArrowDownLeft /> : <FiArrowUpRight />}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{t.description}</p>
                    <p className="text-xs text-gray-400">
                      {t.paymentId} · {t.paymentMode} · {new Date(t.createdAt).toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
                <span className={`font-bold ${t.type === 'CREDIT' ? 'text-green-700' : 'text-red-700'}`}>
                  {t.type === 'CREDIT' ? '+' : '-'}₹{t.amount.toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
